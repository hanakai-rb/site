# Site kit

Other sites on hanakai.org (such as the API docs at `/api/`) use the site's header, footer and design. The site puts these in a _site kit_ for them. The kit is not part of the site, and the site does not serve it: CI publishes it on the `site-kit` branch of this repo, and the other sites get it from there.

The first three sections are for the people who build a site that uses the kit. The last three are for the people who work on this site.

The code is in `app/site_kit/`, `app/views/site_kit/` and `app/templates/site_kit/`.

## The `site-kit` branch

The `site-kit` branch holds only the kit's files. It shares no history with `main`. Each new kit is one commit on top of the last, and each commit's message names the site commit that the kit came from. Only CI writes to this branch, so do not edit it or push to it.

To get the newest kit:

```shell
$ git clone --depth 1 --branch site-kit https://github.com/hanakai-rb/site.git site-kit
```

To see what changed between two kits, look at the branch's history:

```shell
$ git clone --branch site-kit https://github.com/hanakai-rb/site.git site-kit
$ git -C site-kit log -p
```

## What the kit contains

- `manifest.json` has these keys:
  - `format` is the kit format version.
  - `tailwind_build_lines` lists the lines that run the site's own Tailwind build (see below).
  - `files` lists every file in the kit, other than the manifest.
- `header.html` is the site header, rendered from `app/templates/layouts/header/`. It has no announcement banner. Its "Learn" item is active. It ends with the inline script that sets the wordmarks.
- `footer.html` is the site footer, rendered from `app/templates/layouts/footer/`. It ends with the search modal from `app/templates/search/`, which the header's search buttons open.
- `scripts.html` is the inline theme script for the page `<head>`.
- `css/*.css` are the CSS sources from `app/assets/css/`, unchanged.
- `js/*` is the compiled JS bundle. The entry point is `js/app.js`. The other `.js` files are chunks that it imports. The `.map` files are their source maps, with the names that the comments at the end of the JS files give them.
- `fonts/*` are the fonts from `app/assets/fonts/`, in the same folders.
- `logos/*.svg` are the Hanakai, Hanami, Dry and Rom logos. Each logo has two files.
  - `logos/<name>.svg` is the static logo. Use it as an image file.
  - `logos/<name>-animated.svg` is the animated logo. Put its content inline in the page, because the kit's CSS (`css/animated-logos.css`) and JS (the `anim-logo-tap` view) animate its parts. It is 64 pixels wide and high; set another size with CSS. It plays when the pointer enters the nearest element around it with the class `hk-project-heading`, or the logo itself when there is no such element.
- `projects.yml` is a copy of `content/projects.yml`.

All links in the header and footer are root-relative, so a site that uses the kit must be served on hanakai.org.

The search modal searches the site's own Pagefind index, at `/pagefind/` on hanakai.org. Its results are pages of the site, such as the guides. It does not search the pages of the site that uses the kit.

## How to use the kit

- Put the content of `scripts.html` in `<head>`. It must run before first paint. It sets the `dark` and `mac` classes and `data-theme-pref` on `<html>`, from the `hk-color-scheme` key in `localStorage`.
- Give `<html>` a theme class, such as `theme-hanakai` or `theme-hanami`.
- The kit does not include the other attributes on the `<html>` and `<body>` tags in the site's layout (`app/templates/layouts/app.html.erb`). To get the same behavior, copy them to your own layout.
- Put `header.html` at the start of `<body>`, and `footer.html` at the end. Keep the script at the end of `header.html` directly after the header.
- Load `js/app.js` with `<script type="module">`. Keep all the `js/` files in one directory. Only `app.js` has a stable name. The names of the chunks and the source maps change when their content changes.
- To use one of the site's JS views in your own markup, add its `data-defo-<name>` attribute, such as `data-defo-toggle-class` for the `toggleClass` view. The views are in `app/assets/js/views/index.ts`. The kit does not check that a view you use exists.
- Compile `css/app.css` with your own Tailwind build. Replace the lines that `tailwind_build_lines` lists (today, `@import "tailwindcss"` and `@source` in `css/tailwind.css`) with your own. Your `@source` lines must include `header.html` and `footer.html`, because they use Tailwind classes. Keep `fonts/` next to `css/`, or change the `url()`s in `css/fonts.css`.

## Building the kit

```shell
$ bin/build-site-kit
```

This compiles the assets (`bundle exec hanami assets compile`), then runs `bundle exec rake site_kit:build`, which writes the kit to `tmp/site-kit/`. It takes a few seconds, and does not need the full static build.

The same sources give the same files (`spec/site_kit/builder_spec.rb` checks this), so a push that does not change the kit publishes nothing. The one exception is the year in the footer. When the year changes, the daily CI run publishes a new kit.

To preview the API docs with a local change to the kit, run `bin/build-site-kit`, then build the docs with `SITE_KIT_DIR` set to this repo's `tmp/site-kit/`. See the docs repo's README.

## How the kit is published

Two jobs in `.github/workflows/ci.yml` publish the kit. They run on each push to `main` and on the daily scheduled run. Pull requests do not publish a kit.

1. The "Build site kit" job runs `bin/build-site-kit` and uploads the kit. This job has a read-only token.
2. The "Publish site kit" job waits for the lint, the tests, the site's deploy and the kit build to succeed. It downloads the kit and runs `bin/publish-site-kit`, which commits the kit to the `site-kit` branch and pushes it. This job has the token that can push, so it does not install or run npm packages or gems.

`bin/publish-site-kit` pushes only when the kit's files changed. Most pushes, such as a blog post or a change to a guide's text, do not change the kit, and then nothing is committed or pushed. It also publishes nothing when the kit on the branch is from a newer site commit. This can happen when the runs for two pushes finish in the wrong order.

Only one publish job runs at a time. GitHub keeps only the newest waiting publish job and cancels the others. If GitHub cancels the job for the newest commit, the daily scheduled run publishes that kit.

The jobs do not tell the sites that use the kit about a new kit. Each of those sites watches the `site-kit` branch for new commits.

`bin/publish-site-kit KIT_DIR REMOTE` works in a temporary clone, so it does not change your working tree, index or branches. Both arguments are required. It prints what it did. To try it without GitHub, give it a local bare repo as the remote:

```shell
$ git init --bare /tmp/site-kit-remote.git
$ bin/publish-site-kit tmp/site-kit /tmp/site-kit-remote.git
```

## Changing the kit

Change the layout partials as usual. The next kit build uses them. When you make a change that needs a change in the sites that use the kit, increment `FORMAT_VERSION` in `app/site_kit/builder.rb`.

Other sites use some of the site's JS views (in `app/assets/js/views/index.ts`) in their own templates. If you rename or remove a view, or change the options that it reads, the attribute on those sites stops working, and the page shows no error. Before you make such a change, search the templates of those sites for the view's `data-defo-<name>` attribute, and change them first.
