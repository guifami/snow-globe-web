// node studio/studio.mjs <job> [option=value…]
// Serves the studio page, opens it in a headless Chrome and writes to disk the files that it sends back.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BROWSERS = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
];
const PAGE =
  '<!doctype html><meta charset="utf-8"><title>Studio</title><script type="module" src="/main.js"></script>';

const [job = 'photos', ...options] = process.argv.slice(2);
const query = new URLSearchParams([['job', job], ...options.map((option) => option.split('='))]);

const bundle = await build({
  entryPoints: [join(ROOT, 'studio/src/main.ts')],
  bundle: true,
  format: 'esm',
  target: 'es2022',
  write: false,
  logLevel: 'error',
});

const body = async (request) => {
  const parts = [];
  for await (const part of request) parts.push(part);
  return Buffer.concat(parts);
};

const server = createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://studio').pathname);
  if (path === '/main.js') {
    response
      .writeHead(200, { 'content-type': 'text/javascript' })
      .end(bundle.outputFiles[0].contents);
  } else if (path.startsWith('/weights/')) {
    response.end(readFileSync(join(ROOT, 'node_modules/oidn-weights', path.slice(9))));
  } else if (path.startsWith('/save/')) {
    const file = join(ROOT, path.slice(6));
    if (!file.startsWith(ROOT)) return response.writeHead(403).end();
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, await body(request));
    response.end();
  } else if (path.startsWith('/public/') && existsSync(join(ROOT, path))) {
    response.end(readFileSync(join(ROOT, path)));
  } else if (path === '/log') {
    console.log((await body(request)).toString());
    response.end();
  } else if (path === '/done') {
    const failure = (await body(request)).toString();
    response.end();
    if (failure) console.error(failure);
    close(failure ? 1 : 0);
  } else {
    response.writeHead(200, { 'content-type': 'text/html' }).end(PAGE);
  }
});
await new Promise((ready) => server.listen(0, '127.0.0.1', ready));

const browser = BROWSERS.find((path) => path && existsSync(path));
if (!browser) throw new Error('Chrome not found. Set its path in the CHROME variable.');
const chrome = spawn(
  browser,
  [
    '--headless=new',
    '--enable-unsafe-webgpu',
    '--ignore-gpu-blocklist',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--no-first-run',
    `--user-data-dir=${mkdtempSync(join(tmpdir(), 'studio-'))}`,
    `http://127.0.0.1:${server.address().port}/?${query}`,
  ],
  { stdio: 'ignore' },
);

function close(code) {
  chrome.kill();
  server.close();
  process.exit(code);
}
process.on('SIGINT', () => close(130));
process.on('SIGTERM', () => close(143));
