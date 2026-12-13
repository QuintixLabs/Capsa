// ============================================================
// scripts/shared/log.mjs
// Colors for the terminal and build logs.
// ============================================================

// Off when the output goes to a file. NO_COLOR=1 turns colors off, FORCE_COLOR=1 turns them on.
const { env } = process;
export const colorsOn = env.NO_COLOR ? false
  : env.FORCE_COLOR ? env.FORCE_COLOR !== '0'
  : Boolean(process.stdout.isTTY || env.CI || env.WORKERS_CI || env.CF_PAGES || env.NETLIFY || env.VERCEL);

const style = (open, close) => (text) => (colorsOn ? `\x1b[${open}m${text}\x1b[${close}m` : String(text));

export const bold = style(1, 22);
export const red = style(31, 39);
export const green = style(32, 39);
export const yellow = style(33, 39);
export const cyan = style(36, 39);
export const grey = style(90, 39);

// Picks the color by how the line starts.
export function paint(line) {
  const problem = /^(Build failed:)([\s\S]*)$/.exec(line);
  if (problem) return bold(red(problem[1])) + red(problem[2]);
  if (/^\s+- /.test(line)) return red(line);
  const warning = /^(Heads up:)([\s\S]*)$/.exec(line);
  if (warning) return bold(yellow(warning[1])) + yellow(warning[2]);
  if (line.endsWith('all files fit')) return green(line);
  return line;
}
