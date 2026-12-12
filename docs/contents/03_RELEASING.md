# Releasing

This page is for maintainers. If you're contributing, you don't need any of this.

## How it works

| Branch | For |
|---|---|
| `dev` | Your own work in progress, messy is fine |
| `master` | Finished work |

People update their copy with `git pull` or the **Update Capsa** workflow, so **whatever is on `master` is what they get**, even without a release. Only push things there that work.

A release tells people what's new. It only starts when the version in `package.json` changes on `master`.

Never make a version tag by hand. Publishing a release creates it.

`dev` is public, so don't commit anything private to it.

## Testing

Test on your own PC, no need to push anything for it:

```sh
npm run dev      # run it
npm run build    # make the real site
npm run preview  # look at it
```

## Working on dev

Do all your work on `dev`, docs and README changes too. Never commit straight to `master`.

The first time, make the branch with `git switch -c dev`. After that:

```sh
git switch dev
git add -A
git commit -m "fix: the thing"
git push origin dev
```

See [Committing](/docs/contents/02_COMMITING.md) for how to write the message: every commit appears in the release notes.

## Moving dev to master

When it works, make `master` the same as `dev`:

```sh
git push origin dev:master
```

Every commit you made on `dev` goes to `master` as it is, in the same order.

If Git answers **rejected (non-fast-forward)**, `master` has a commit that `dev` doesn't (something was committed straight to `master`, or a pull request was merged there). Nothing was changed. Bring that commit into `dev` first, then push again:

```sh
git switch dev
git pull
git fetch origin
git merge origin/master -m "chore: merge master into dev"
git push origin dev
git push origin dev:master
```

Never use `--force` here: it would throw away whatever is only on `master`.

## Pull requests

To try one on your PC, using its number:

```sh
git fetch origin pull/123/head:pr-123
git switch pr-123
npm run dev
```

This runs their code on your PC, so read the changes first, especially in `scripts/`.

To merge it, use **Squash and merge** on GitHub, so it lands as one clean commit. That puts it on `master`, so bring `dev` along:

```sh
git switch dev
git pull
git fetch origin
git merge origin/master -m "chore: merge master into dev"
git push origin dev
```

## Publishing a release

1. Set the new version, like `1.1.0`, with no `v`:

   ```sh
   git switch dev
   npm version 1.1.0 --no-git-tag-version
   ```

   This changes `package.json`. The footer of the page reads the version from there.

2. Commit it on `dev`, then make `master` the same as `dev`:

   ```sh
   git add package.json
   git commit -m "chore: release 1.1.0"
   git push origin dev
   git push origin dev:master
   ```

3. On GitHub, open **Releases**. After about a minute, a draft called `v1.1.0` shows up with the commits sorted under headings, how to get it, and the contributors. Only maintainers can see it.
4. Edit the notes. Remove anything that doesn't matter to users.
5. Click **Publish release**. This creates the tag and makes it public.

## If the workflow fails

No draft is made. **Actions** shows what failed. Push the fix to `master`, then open **Actions**, then **Release**, and click **Run workflow** to try again with the same number.

To make the notes again, delete the draft first, then run the workflow.

## The Update Capsa workflow

`.github/workflows/update.yml` runs in people's own copies, never here. It replaces `src/` and `scripts/` with the ones on `master`, and stops if anything else would change. It can't update itself or other workflows, because GitHub doesn't allow that, so anything people need should be in `src/` or `scripts/`.

## Checking the host limits

Hosts change their limits sometimes. The links to each one are at the top of `scripts/hosts/hosts.mjs`. If a number changed, update it there, in `scripts/hosts/page-info.mjs` (the text in the "?" window) and in the README.

## Version numbers

- **Bug fixes:** `1.0.0` to `1.0.1`
- **New features:** `1.0.1` to `1.1.0`
- **Big changes that break things for users:** `1.1.0` to `2.0.0`
