#!/usr/bin/env node
/**
 * Build the Pagefind search index for a static build of the site.
 *
 * Usage: node bin/search_index/build.mjs <build dir>
 *
 * The index is written to <build dir>/pagefind/.
 *
 * Only pages with a `data-pagefind-body` attribute belong in the index. When any page has this
 * attribute, Pagefind leaves out every page without it. Most of the pages do not have it. Pagefind
 * takes most of its time to parse HTML, so this script finds the pages with the attribute first,
 * and gives Pagefind those pages only. The index is the same as the one that Pagefind makes from
 * the whole build directory.
 */

import { readFile, readdir } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import * as pagefind from "pagefind";

const BODY_ATTRIBUTE = "data-pagefind-body";

// Returns the paths of the pages to index, relative to the build directory.
async function findPages(buildRoot) {
  const paths = (await readdir(buildRoot, { recursive: true })).filter((path) => path.endsWith(".html")).sort();

  const indexed = await Promise.all(
    paths.map(async (path) => (await readFile(join(buildRoot, path))).includes(BODY_ATTRIBUTE)),
  );

  return paths.filter((_, i) => indexed[i]);
}

async function main() {
  const buildDir = process.argv[2];
  if (!buildDir) {
    console.error("Usage: build.mjs <build dir>");
    process.exit(1);
  }

  const buildRoot = resolve(buildDir);
  const outputPath = join(buildRoot, "pagefind");
  const start = Date.now();

  const pages = await findPages(buildRoot);
  if (pages.length === 0) throw new Error(`No pages in ${buildDir} have a ${BODY_ATTRIBUTE} attribute`);

  const { index, errors } = await pagefind.createIndex();
  if (!index) throw new Error(`Pagefind did not start: ${errors.join(", ")}`);

  // Pagefind reads the files itself, and makes each page's URL from its path within the build
  // directory. The glob lists every page to index, such as "{blog.html,learn/hanami.html}".
  const added = await index.addDirectory({ path: buildRoot, glob: `{${pages.join(",")}}` });
  if (added.errors.length > 0) throw new Error(`Pagefind did not index the pages: ${added.errors.join(", ")}`);
  if (added.page_count !== pages.length) {
    throw new Error(`Pagefind indexed ${added.page_count} pages, but ${pages.length} pages were expected`);
  }

  const written = await index.writeFiles({ outputPath });
  if (written.errors.length > 0) throw new Error(`Pagefind did not write the index: ${written.errors.join(", ")}`);

  const elapsed = ((Date.now() - start) / 1000).toFixed(2);
  console.log(`✓ Search index: ${pages.length} pages in ${elapsed}s → ${relative(process.cwd(), outputPath)}/`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pagefind.close());
