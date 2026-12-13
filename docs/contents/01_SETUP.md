# Setup

Capsa is plain HTML, CSS and JavaScript, with nothing to install. The website is in `src/`. The scripts that build it are in `scripts/`.

## What you need

- [Node.js](https://nodejs.org) 18.17 or newer
- [Git](https://git-scm.com)

## Get the code

Fork Capsa on GitHub, then:

```sh
git clone https://github.com/YOUR-NAME/Capsa.git
cd Capsa
git switch -c my-change
```

## Run it

```sh
npm run dev
```

Open http://localhost:4173. When you save a change, Capsa builds again and the page reloads by itself.

Only your own computer can open it. To try it on your phone too, run `npm run dev -- --lan` and open the address it prints.

If you change `scripts/dev.mjs` or `scripts/serve.mjs`, stop it with `Ctrl+C` and run it again.

## Add some files

Put anything you want in `files/`: pictures, videos, folders inside folders. Git ignores them, so they never end up in your pull request. Only `files/example/` is part of the repo.

## The toolbox

In dev mode there's a toolbox icon in the footer. It lets you see things that are hard to trigger by hand:

- every kind of notification
- the storage bar filling up
- what the build says when files don't fit on a host
- the loader

## Try it as a host

Each host has its own limits. These build the site as if you were on that host:

```sh
npm run dev:cloudflare
npm run dev:github-pages
npm run dev:netlify
npm run dev:vercel
```

## Build it

```sh
npm run build
npm run preview
```

The finished site ends up in `dist/`, and `preview` shows it. This is what visitors get, so the toolbox isn't there. Don't edit anything in `dist/`, the next build replaces it.

## Files from another folder

Your files don't have to be in `files/`. Put the path of any folder in `capsa.config.json`:

```json
"folder": "D:/My media"
```

This only works when you build on your own PC, because hosts can't see your folders.

## Capsa in a subfolder

On your own server, Capsa can be part of another site, like `example.com/media/`. Tell it which folder that is in `capsa.config.json`:

```json
"base": "/media/"
```

GitHub Pages sets this by itself, and the other hosts don't need it.

## Where things are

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
    windows/            the keyboard shortcuts
    page/               toasts, 404, load time
    dev/                the dev toolbox, only in `npm run dev`
    shared/             small helpers the other files use
  assets/
    logos/
      transparent/      the symbol on its own (SVG and PNG)
      background/       the symbol on its dark square: favicons and app icons
    banners/            for the README
    buttons/            the deploy buttons in the README
    fonts/              Geist
    icons/
      general/          file and folder icons in the list
      ui/               buttons and toasts (copy, close, download...)
      footer/           keyboard, GitHub and Ko-fi icons
scripts/
  build.mjs             builds dist/
  dev.mjs               builds, serves, and rebuilds when you save
  serve.mjs             local preview
  cleanup.mjs           removes old deleted files from a copy's history on GitHub
  build/                reads your files, fills in the page, joins the CSS, writes dist/
  hosts/                each host's limits, and the checks
  shared/               config, paths, log colors
  update/               auto updates and npm run update
```

If you add a CSS file, also add it to the list in `scripts/build/styles.mjs`. The build reminds you if you forget.

## If something goes wrong

Build errors show in the terminal, in red. For the page, press `F12` to open the developer tools and look at the **Console**. Put what you find in your issue.

---

#### [02. Committing ➔](/docs/contents/02_COMMITING.md)
