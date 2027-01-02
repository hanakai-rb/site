#!/usr/bin/env node
/**
 * Render og:images from a manifest produced by Ruby.
 *
 * Usage: node bin/og_images/render.mjs <manifest.json>
 *
 * The manifest is an array of entries:
 *   { output: "blog/foo.png", template: "post", data: { title, ... } }
 *
 * Output PNGs are written under public/og/ (relative to project root).
 *
 * Renders are cached at tmp/og_images/cache/<sha256>.png, content-addressed
 * by the entry's {template, data}. Two manifest entries with the same inputs
 * but different output paths share a single render. The cache is invalidated
 * wholesale when the renderer fingerprint (this script, templates, fonts,
 * deps) changes — see computeRendererFingerprint below.
 *
 * Entries that are not in the cache are rendered in worker threads, so that
 * several images render at the same time. Each worker thread runs this same
 * script — see renderInWorkers and workerMain below.
 */

import { readFile, writeFile, mkdir, rm, copyFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { availableParallelism } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Worker, isMainThread, workerData } from "node:worker_threads";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";

import { loadFonts } from "./fonts.mjs";
import { templates } from "./templates.mjs";

const projectRoot = resolve(fileURLToPath(import.meta.url), "../../..");
const outputRoot = join(projectRoot, "public", "og");
const cacheRoot = join(projectRoot, "tmp", "og_images", "cache");
const fingerprintPath = join(cacheRoot, ".fingerprint");

const WIDTH = 1024;
const HEIGHT = 630;

// Bump to force a fresh render on next run. This works because render.mjs is
// itself one of the files hashed into the renderer fingerprint, so any edit
// will invalidate the cache.
const CACHE_VERSION = "1";

async function listFontFiles() {
  const fontsDir = join(projectRoot, "app", "assets", "fonts");
  const out = [];
  async function walk(dir) {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.isFile() && entry.name.endsWith(".woff2")) out.push(full);
    }
  }
  await walk(fontsDir);
  return out;
}

// Hash of every input that affects how an entry renders, independent of the
// entry itself. A change here wipes the whole cache.
//
// Hashes project-relative paths (not absolute) so the fingerprint is stable
// across machines — local dev and CI must agree.
async function computeRendererFingerprint() {
  const absolutePaths = [
    fileURLToPath(import.meta.url),
    join(projectRoot, "bin", "og_images", "templates.mjs"),
    join(projectRoot, "bin", "og_images", "fonts.mjs"),
    join(projectRoot, "package-lock.json"),
    ...(await listFontFiles()),
  ];

  const entries = absolutePaths
    .map((abs) => ({ rel: relative(projectRoot, abs), abs }))
    .sort((a, b) => a.rel.localeCompare(b.rel));

  const hash = createHash("sha256");
  for (const { rel, abs } of entries) {
    // Null byte separator prevents (path, content) pairs from concatenating
    // ambiguously — e.g., ("a", "bc") colliding with ("ab", "c").
    hash.update(rel);
    hash.update("\0");
    hash.update(await readFile(abs));
    hash.update("\0");
  }
  return hash.digest("hex");
}

// Recursively sort object keys so that the JSON we hash is order-independent.
// Defends against future reordering of fields in the Ruby manifest builder.
function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value !== null && typeof value === "object") {
    return Object.keys(value)
      .sort()
      .reduce((acc, key) => {
        acc[key] = sortKeys(value[key]);
        return acc;
      }, {});
  }
  return value;
}

function entryKey(entry) {
  const canonical = JSON.stringify({
    template: entry.template,
    data: sortKeys(entry.data),
  });
  return createHash("sha256").update(canonical).digest("hex");
}

async function readFingerprint() {
  try {
    return (await readFile(fingerprintPath, "utf8")).trim();
  } catch {
    return null;
  }
}

// If the renderer fingerprint differs from the one stored alongside the
// cache, wipe the cache directory and write the new fingerprint. Safe to
// call when the cache directory does not yet exist.
async function ensureCacheReady(currentFingerprint) {
  if ((await readFingerprint()) === currentFingerprint) return;

  await rm(cacheRoot, { recursive: true, force: true });
  await mkdir(cacheRoot, { recursive: true });
  await writeFile(fingerprintPath, currentFingerprint);
}

async function renderEntry(entry, fonts) {
  const template = templates[entry.template];
  if (!template) throw new Error(`Unknown template: ${entry.template}`);

  const tree = template(entry.data);
  const svg = await satori(tree, { width: WIDTH, height: HEIGHT, fonts });
  // Satori converts all text to paths, so Resvg needs no fonts. By default, Resvg scans every font
  // installed on the system for each image, which can take longer than the render itself.
  return new Resvg(svg, {
    fitTo: { mode: "width", value: WIDTH },
    font: { loadSystemFonts: false },
  })
    .render()
    .asPng();
}

// Renders the given jobs in worker threads. Each thread takes an equal share of the jobs.
//
// The fonts are loaded here and given to each thread, because wawoff2 does not decompress fonts
// correctly inside a worker thread. A fully warm cache has no jobs, and so loads no fonts.
async function renderInWorkers(jobs) {
  if (jobs.length === 0) return;

  const fonts = await loadFonts();
  const workerCount = Math.min(availableParallelism(), jobs.length);

  const workers = Array.from({ length: workerCount }, (_, i) => {
    const workerJobs = jobs.filter((_, j) => j % workerCount === i);

    return new Promise((resolve, reject) => {
      const worker = new Worker(new URL(import.meta.url), { workerData: { jobs: workerJobs, fonts } });
      worker.on("error", reject);
      worker.on("exit", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`og:image worker thread stopped with exit code ${code}`));
      });
    });
  });

  await Promise.all(workers);
}

// Runs in each worker thread. Renders the thread's jobs, and writes each image to the cache and to
// its output paths.
async function workerMain() {
  const { jobs, fonts } = workerData;

  for (const { entry, cachePath, outPaths } of jobs) {
    const png = await renderEntry(entry, fonts);
    await writeFile(cachePath, png);
    for (const outPath of outPaths) await writeFile(outPath, png);
  }
}

async function main() {
  const manifestPath = process.argv[2];
  if (!manifestPath) {
    console.error("Usage: render.mjs <manifest.json>");
    process.exit(1);
  }

  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));

  await ensureCacheReady(await computeRendererFingerprint());
  await mkdir(outputRoot, { recursive: true });

  let hits = 0;
  const start = Date.now();

  // The entries to render, by cache path. Entries with the same inputs share one render.
  const jobs = new Map();

  for (const entry of manifest) {
    const cachePath = join(cacheRoot, `${entryKey(entry)}.png`);
    const outPath = join(outputRoot, entry.output);
    await mkdir(dirname(outPath), { recursive: true });

    if (jobs.has(cachePath)) {
      jobs.get(cachePath).outPaths.push(outPath);
    } else if (existsSync(cachePath)) {
      await copyFile(cachePath, outPath);
      hits += 1;
    } else {
      jobs.set(cachePath, { entry, cachePath, outPaths: [outPath] });
    }
  }

  await renderInWorkers([...jobs.values()]);
  const misses = manifest.length - hits;

  const elapsed = ((Date.now() - start) / 1000).toFixed(2);
  console.log(`✓ og:images: ${hits} cached, ${misses} rendered in ${elapsed}s → public/og/`);
}

if (isMainThread) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
} else {
  await workerMain();
}
