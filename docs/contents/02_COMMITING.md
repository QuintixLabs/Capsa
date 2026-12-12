# Committing

Try to stick to Conventional Commits:

- `type: short summary`
- or `type(scope): short summary`

#### Common types:

- `feat:` → new features
- `fix:` → bug fixes
- `docs:` → documentation changes
- `refactor:` → internal cleanup (no behavior change)
- `chore:` → for small project updates
- `test:` → tests

Keep it short and clear. Don't overthink it.

If it helps, include the issue number:

- `fix(search): find files with capital letters (#6)`

#### Examples:

- `feat(listing): filter a folder by file type`
- `fix(windows): stop the page from scrolling behind them`
- `docs: clarify the setup steps`


## Before pushing

- Make sure it works locally with `npm run dev`
- Run `npm run build` and check that it finishes without errors
- Try what you changed with the mouse, the keyboard and a small window
- Keep commits focused (don't mix unrelated stuff)
- Push with a clear message

## Your commits are public

Your commit messages end up in the release notes, so write them for the people using Capsa. For example, `fix: open folders when clicking fast` tells a user what changed, while `fix: stuff` doesn't.

#### [03. Releasing ➔](/docs/contents/03_RELEASING.md)
