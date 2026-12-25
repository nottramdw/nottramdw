// Local preview: the real README.md in GitHub's light and dark themes, with the cards on this disk. http://localhost:4173
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { CARDS_URL } from './lib/images.mjs';

const port = Number(process.env.PORT ?? 4173);
const cards = new URL('./cards/', import.meta.url);

function panel(readme, name) {
  const body = name === 'dark'
    ? readme.replace(/<source[^>]*srcset="([^"]+)"[^>]*>(<img[^>]*src=")[^"]+/g, '$2$1')
    : readme.replace(/<source[^>]*>/g, '');
  return `<section class="${name}"><h2>${name === 'dark' ? 'Dark' : 'Light'}</h2><article>${body}</article></section>`;
}

const MOTION = '?motion=always';

const page = (readme, forced) => `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Profile preview</title>
<style>
  body{margin:0;display:flex;flex-wrap:wrap;font:14px/1.5 system-ui,sans-serif}
  section{flex:1 1 900px;box-sizing:border-box;padding:24px 16px 64px}
  .light{background:#fff;color:#1f2328;--line:#d1d9e0}
  .dark{background:#0d1117;color:#f0f6fc;--line:#3d444d}
  h2{max-width:894px;margin:0 auto 8px;font-size:14px}
  article{box-sizing:border-box;max-width:894px;margin:auto;padding:24px;border:1px solid var(--line);border-radius:6px;font-size:16px}
  .note{flex:1 0 100%;padding:10px 16px;background:#161b22;color:#f0f6fc;text-align:center} .note a{color:inherit}
  .still{display:none} @media (prefers-reduced-motion:reduce){.still{display:block}}
  p{margin:0 0 16px} img{max-width:100%;vertical-align:middle}
</style>
${forced
    ? '<div class="note">Motion is forced on for this preview. <a href="/">Show what your browser really shows</a></div>'
    : `<div class="note still">Your system has animations turned off, so the cards stand still. <a href="/${MOTION}">Play them anyway</a></div>`}
${panel(readme, 'dark')}${panel(readme, 'light')}</html>`;

createServer(async (req, res) => {
  const { pathname: path, search } = new URL(req.url, 'http://localhost');
  const forced = search === MOTION;
  try {
    if (path === '/') {
      let html = page((await readFile(new URL('../README.md', import.meta.url), 'utf8')).replace(CARDS_URL, 'profile/cards/'), forced);
      if (forced) html = html.replace(/(<img[^>]*src="[^"]+\.svg)/g, `$1${MOTION}`);
      return res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(html);
    }
    const file = path.match(/^\/profile\/cards\/([\w-]+\.svg)$/)?.[1];
    if (!file) return res.writeHead(404).end('Not found');
    let svg = await readFile(new URL(file, cards), 'utf8');
    if (forced) svg = svg.replace('(prefers-reduced-motion:no-preference)', 'all');
    res.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'no-store' }).end(svg);
  } catch {
    res.writeHead(404).end('Not found. Run npm run render first.');
  }
}).listen(port, '127.0.0.1', () => console.log(`Preview: http://localhost:${port}`));
