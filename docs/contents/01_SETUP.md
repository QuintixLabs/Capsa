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

## Where things are

The README has the [project layout](/README.md#project-layout). `src/css/` has the same folders as `src/js/`.

If you add a CSS file, also add it to the list in `scripts/build/styles.mjs`. The build reminds you if you forget.

## If something goes wrong

Build errors show in the terminal, in red. For the page, press `F12` to open the developer tools and look at the **Console**. Put what you find in your issue.

---

#### [02. Committing ➔](/docs/contents/02_COMMITING.md)
