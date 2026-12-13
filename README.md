<h1 id="start-of-content" align="center">
  <a id="start-of-content" target="_blank"><img src="./src/assets/banners/banner-2.png" alt="Capsa" width="900"></a>
</h1>
<p align="center"><strong>A clean and simple way to turn free cloud hosting into your own file storage.</strong></p>


<p align="center">
<a href="#-what-is-it-for">💡 What is it for?</a> •
<a href="#-installation">📦 Installation</a> •
<a href="#-best-place-to-host">🏆 Best place to host</a> •
<a href="#-updating">🔄 Updating</a> •
<a href="#%EF%B8%8F-uninstalling">🗑️ Uninstalling</a> •
<a href="#-faq">❓ FAQ</a>
</p>

## 💡 What is it for?

Put your images, videos and downloads online for free, and use their links anywhere: your website, blog or app.

For example, your blog is on Netlify, where every image uses up your monthly limit. Put the images on Capsa instead, copy their links and use them in your blog:

```html
<img src="https://your-capsa.workers.dev/blog/photo.jpg">
```

You don't need to keep a PC or server running, and you stay in control of your files.

## 📦 Installation

### ☁️ The easy way, in your browser

**1.** Pick a host, click its button and log in. You get your own copy of Capsa on your GitHub, and your site goes online.

| Host | Pick it if | Deploy |
|---|---|---|
| **Cloudflare** | You want the best free plan | <a href="https://deploy.workers.cloudflare.com/?url=https://github.com/QuintixLabs/Capsa"><img src="./src/assets/buttons/cloudflare.svg" alt="Deploy to Cloudflare" height="32"></a> |
| **Vercel** | You have files over 25 MB | <a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FQuintixLabs%2FCapsa&amp;build-command=npm%20run%20build&amp;output-directory=dist&amp;project-name=capsa&amp;repository-name=Capsa"><img src="./src/assets/buttons/vercel.svg" alt="Deploy with Vercel" height="32"></a> |
| **GitHub Pages** | You don't want another account<br><sub>Make your copy **Public** (not needed with GitHub Pro), then in **Settings → Pages** set **Source** to **GitHub Actions**</sub> | <a href="https://github.com/new?template_owner=QuintixLabs&amp;template_name=Capsa&amp;name=Capsa"><img src="./src/assets/buttons/github-pages.svg" alt="Deploy to GitHub Pages" height="32"></a> |
| **Netlify** | You already use it, and your site is small | <a href="https://app.netlify.com/start/deploy?repository=https://github.com/QuintixLabs/Capsa"><img src="./src/assets/buttons/netlify.svg" alt="Deploy to Netlify" height="32"></a> |

Not sure which one to pick? See [Best place to host](#-best-place-to-host).

**2.** Open your copy on GitHub and go into the [`files/`](files/) folder.

**3.** Click **Add file → Upload files**, drop your files there and click **Commit changes**.

That's it. Your site updates by itself every time you add files.

##

### 💻 From your PC

> [!WARNING]
> Capsa is made to put your files online for free, not to run on your own PC or server. You can still do that, but I don't recommend it.
>
> Visitors can only look at files and download them. If you want to upload, rename or delete files from your browser, use [File Browser](https://github.com/filebrowser/filebrowser) or something similar instead.

This puts your site on Cloudflare without a copy on GitHub. You need [Node.js](https://nodejs.org) 24 or newer, [Git](https://git-scm.com) and a free [Cloudflare](https://dash.cloudflare.com/sign-up) account.

```sh
git clone https://github.com/QuintixLabs/Capsa.git
cd Capsa
```

Put your files in the [`files/`](files/) folder, then:

```sh
npm run dev                  # see it on your PC first
npm run deploy:cloudflare    # put it online
```

To host it on your PC instead of Cloudflare, run `npm run build` and point your web server (like Caddy or nginx) to the `dist/` folder.

## 🏆 Best place to host

The numbers are for the free plans. Traffic is everything your visitors load, like pictures they open and videos they watch.

| Host | Rating | Monthly traffic | Biggest file | Space | Good to know |
|---|:---:|---|---|---|---|
| **Cloudflare** | ★★★★★ | Unlimited | 25 MB | 20,000 files | The best choice for most people |
| **Vercel** | ★★★★☆ | 100 GB | 100 MB | No set limit | Better if you have big files |
| **GitHub Pages** | ★★★☆☆ | 100 GB | 100 MB | 1 GB | One extra step, and your repo has to be public |
| **Netlify** | ★★☆☆☆ | About 15 GB | 10 MB advised | 54,000 files per folder | Lots of space, but every time you add files, it uses some of your traffic. Your sites are paused when it runs out |
| **Your own PC** | ★★☆☆☆ | Depends on your internet | No limit | Your disk | You control everything, but it has to stay online |

Capsa's own files count too: a page for each folder, plus about 70 more. Hosts change their limits sometimes, so check theirs before you upload a lot.

If your files are on GitHub, keep your repo under 5 GB, whichever host you use. GitHub recommends that. Deleted files count too, but Capsa [cleans those up](#-faq) for you. If you need more space, use [From your PC](#-from-your-pc) instead, because those files never go to GitHub.

## 🔄 Updating

Capsa updates by itself every time your site is built, like when you add, edit or delete files. To turn that off, set [`autoUpdate`](capsa.config.json#L8) to `false`.

To update right now, or to save the new version in your copy, open **Actions → Update Capsa** in your copy on GitHub and click **Run workflow**. On your PC, run `npm run update`.

Your files and settings stay as they are, and if you changed Capsa's code, your changes stay too.

## 🗑️ Uninstalling

Delete the project on your host, then delete your copy of Capsa. Keep your [`files/`](files/) folder if you still need what's in it.

## ❓ FAQ

<details>
<summary><strong>Why not just put my files in my website's repo?</strong></summary>
<p></p>

If you have one small website, do that, it works fine. Capsa is for when you use the same files in more than one place, don't want them to use up your website's bandwidth, want to keep big videos out of your code, or want a page where you and other people can search through them and download them.

</details>

<details>
<summary><strong>Can other people see my files?</strong></summary>
<p></p>

Yes. Anyone with the link can open and download them, even if your copy on GitHub is private. Don't upload anything personal.

</details>

<details>
<summary><strong>Do I need to change any settings?</strong></summary>
<p></p>

Usually not, Capsa knows which host it's on. If you want another name in the browser tab, change [`title`](capsa.config.json#L2), and if you're on Cloudflare's paid plan and have more than 20,000 files, change [`plan`](capsa.config.json#L7) from `"free"` to `"paid"`. To show your own GitHub or Ko-fi in the footer, change [`links`](capsa.config.json#L10). It's all in [`capsa.config.json`](capsa.config.json).

</details>

<details>
<summary><strong>What if a file is too big?</strong></summary>
<p></p>

The build stops and tells you which file it is. Your site stays online with the files it had before.

</details>

<details>
<summary><strong>What happens to files I delete?</strong></summary>
<p></p>

They leave your site right away, but GitHub keeps them in your repo's history, where they still take up space. When your repo reaches 4 GB, Capsa removes the ones you deleted or replaced more than 7 days ago. After that you can't get them back. The files you still have never change.

If you also have your repo on your PC, Git may refuse your next push after a cleanup. Run `git pull --rebase --autostash` there once.

To turn it off, set [`autoCleanup`](capsa.config.json#L9) to `false`. To clean up right now, open **Actions → Clean up deleted files** in your copy, click **Run workflow** and enter `0`.

</details>

<details>
<summary><strong>GitHub doesn't let me upload a file over 25 MB</strong></summary>
<p></p>

That's a limit of their website. Use Git on your PC for files up to 100 MB, and remove the two `files/` lines from `.gitignore` first.

</details>

## 📄 License
[![GNU GPLv3 Image](https://www.gnu.org/graphics/gplv3-127x51.png)](http://www.gnu.org/licenses/gpl-3.0.en.html)

Capsa is [Free Software](https://en.wikipedia.org/wiki/Free_software): You can use, study, share and modify it at your will. The app can be redistributed and/or modified under the terms of the
[GNU General Public License version 3](https://www.gnu.org/licenses/gpl.html) published by the 
[Free Software Foundation](https://www.fsf.org/).

<div align="right">
<table><td>
<a href="#start-of-content">↥ Scroll to top</a>
</td></table>
</div>
