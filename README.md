<p align="center"><img src="src/assets/logos/background/favicon-512.png" width="96" height="96" alt="Capsa logo"></p>

# Capsa

A tiny, free file index you can host anywhere static: Cloudflare, Netlify, Vercel, GitHub Pages or your own server.

Put files in a folder, run one command, and you get a clean "Index of /" page with search. No server, no database, and your own folders stay clean.

> A *capsa* was the box Romans kept their scrolls in. This one keeps your files.

## How it works

1. `npm run build` scans `files/` and writes **one** list of everything: `_capsa/manifest.json`.
2. One page reads that list and shows whatever folder you open. The build puts a copy of it in each folder of `dist/` (never in your own folders), so every host can serve folders without extra setup.
3. Your files are copied next to it, so their links stay simple: `files/photos/cat.png` is served at `/photos/cat.png`.

## Features

- Pick files with the checkboxes, `Ctrl`/`Cmd`+click, `Ctrl`/`Cmd`+drag (or drag from a checkbox), `Shift`+click or long-press on phones, then download them (several become a .zip)
- Zips are made by a small service worker while the browser downloads them, so they show up in the browser's own downloads with real progress, pause, resume and cancel, with no size limit. Works on any host. Without service workers (plain `http://` sites) it falls back to building the zip in memory, up to 2 GB
- Filter a folder by type (images, videos, audio...)
- Quick look with `Space`: images, videos, audio, PDFs and text, `←` `→` to step through. Clicking a file still opens it the normal way
- Search everything, with suggestions from every folder as you type, and `Tab` to complete a path
- Sort by name, size or date. Your choice is remembered in the browser
- Copy a file's link with one click, or `C`
- A storage bar that shows how much of your host's limit you're using, once the site is on that host. On your own computer there's no limit, so no bar, but the build tells you if your files won't fit the host in `capsa.config.json`
- Keyboard first: `↑` `↓` to move, `Enter` to open, `Backspace` to go up, `Alt`+`←` back to where you were, `/` to search, `?` for all shortcuts
- Links like `/?q=cat` open with a search typed in
- Folders open without reloading the page
- A real 404 page
- Sizes and "Last modified" dates taken from git when your files are committed
- Checks your host's limits (like Cloudflare's 25 MB per file) when building on that host

## Quick start

You need [Node.js](https://nodejs.org) 18 or newer. There is nothing to install.

```sh
git clone https://github.com/QuintixLabs/Capsa.git
cd Capsa
# put your files in files/
npm run dev
```

Open http://localhost:4173. It keeps watching: save a change to Capsa's code, your files or `capsa.config.json` and it builds again, and open tabs reload by themselves. In dev mode a toolbox icon sits in the footer, with tests for the notifications, the storage bar, and the messages each host's build prints at its limits. Normal builds (what your host runs) don't include it.

To build as if you were on a host (its limits are checked, and the storage bar shows where the host has one):

```sh
npm run dev:cloudflare
npm run dev:github-pages
npm run dev:netlify
npm run dev:vercel
```

## Settings

Edit `capsa.config.json`:

| Key | What it does | Default |
|---|---|---|
| `title` | Name in the browser tab | `"Capsa"` |
| `files` | Folder with your files | `"files"` |
| `base` | Set this if the site lives in a subfolder, like `"/my-repo/"` on GitHub Pages | `"/"` |
| `intro` | Lines shown on the home page. Links and `<code>` are allowed | `[]` |
| `links.github`, `links.kofi` | Footer icons. Set to `null` to hide one | Capsa's links |
| `host` | Where you plan to deploy: `"cloudflare"`, `"github-pages"`, `"netlify"` or `"vercel"`. Building on your computer checks your files against its limits. When the build runs on a real host, that host is detected and used instead (and the page gets the storage bar). To see the bar locally: `npm run dev:cloudflare`. Limits: Cloudflare 25 MB per file and 20,000 files; GitHub Pages 100 MB per file and 1 GB total; Netlify 54,000 files per folder (plus a heads-up for files over 10 MB); Vercel none for Git deploys (a heads-up past 100 MB or 15,000 files, the limits for CLI uploads) | `"cloudflare"` |
| `plan` | Your plan on the host, `"free"` or `"paid"`. On Cloudflare, paid allows 100,000 files instead of 20,000 (needs Wrangler 4.34 or newer); on Vercel it raises the CLI upload heads-up from 100 MB to 1 GB | `"free"` |

## Hosting

Every host does the same two things: run `npm run build`, then serve the `dist/` folder. Set those two in your host's settings and you're done.

| Host | Setup |
|---|---|
| **Cloudflare** | `npm run deploy:cloudflare`, or connect the repo in the dashboard: build command `npm run build`, deploy command `npx wrangler deploy`. Cloudflare reads `wrangler.jsonc`, the only host file in the repo. |
| **Netlify** | Build command `npm run build`, publish directory `dist` |
| **Vercel** | Framework "Other", build command `npm run build`, output directory `dist` |
| **GitHub Pages** | Build in an Action and publish `dist/`. If the site is at `user.github.io/repo/`, set `"base": "/repo/"`. |
| **Your own server** | Serve `dist/` with any static server (nginx, Caddy, Apache) |

When the build runs on Cloudflare or GitHub, Capsa notices and checks that host's limits. A file that's too big stops the build with a clear message, instead of a failed deploy. To run the same check on your computer: `node scripts/build.mjs --host=cloudflare`.

## Keeping your files private

`files/` is in `.gitignore`, so your own files never end up in this repo. To deploy from git with your own files:

1. Make a **private** copy of this repo.
2. Remove the `/files/*` lines from its `.gitignore` and commit your files.
3. Pull updates from here whenever you want: `git pull https://github.com/QuintixLabs/Capsa.git master`

## Project layout

```
capsa.config.json       your settings
files/                  your files (not committed)
src/
  index.html            the page template
  css/                  same folders as js/, joined into one capsa.css when building
  js/
    main.js             starts everything
    core/               the file list, opening folders, keyboard, picking, copying links
    listing/
      view/             the folder page: path, rows, storage bar, selection bar
      search/           the search box and the Filter button
      download/         makes zips while the browser downloads them
    windows/            shortcuts, host limits, quick look
    page/               toasts, 404, load time
    dev/                the dev toolbox, only in `npm run dev`
    shared/             small helpers the other files use
  assets/
    logos/
      transparent/      the symbol on its own (SVG and PNG)
      background/       the symbol on its dark square: favicons and app icons
    fonts/              Geist
    icons/
      general/          file and folder icons in the list
      ui/               buttons and toasts (copy, close, download...)
      footer/           keyboard, GitHub and Ko-fi icons
scripts/
  build.mjs             builds dist/
  dev.mjs               builds, serves, and rebuilds when you save
  serve.mjs             local preview
  build/                reads your files, fills in the page, joins the CSS, writes dist/
  hosts/                each host's limits, and the checks
  shared/               config, paths, log colors
```

The [Geist](https://vercel.com/font) font is by Vercel and is under the SIL Open Font License (`src/assets/fonts/OFL.txt`).

## Contributing

Bug reports, ideas and pull requests are welcome. Start with [Contributing](docs/CONTRIBUTING.md).

## Support

If Capsa is useful to you, you can support it on [Ko-fi](https://ko-fi.com/fr0stiwnl).

## License

[GPL-3.0](LICENSE)
