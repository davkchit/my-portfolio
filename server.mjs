import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';

const root = fileURLToPath(new URL('./public/', import.meta.url));
const port = Number(process.env.PORT) || 4173;
const address = `http://127.0.0.1:${port}/`;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
};

const server = createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  try {
    const url = new URL(request.url, address);
    const path = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    const file = resolve(root, '.' + path);
    const withinRoot = relative(root, file);
    const type = types[extname(file)];
    if (withinRoot.startsWith('..') || isAbsolute(withinRoot) || !type) {
      response.writeHead(404).end();
      return;
    }

    const { size } = await stat(file);
    let start = 0;
    let end = size - 1;
    const headers = {
      'Content-Type': type,
      'X-Content-Type-Options': 'nosniff',
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-cache',
    };

    if (request.headers.range) {
      const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range);
      if (range && (range[1] || range[2])) {
        start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
        end = range[1] && range[2] ? Math.min(end, Number(range[2])) : end;
      }
      if (!range || !(range[1] || range[2]) || start > end) {
        response.writeHead(416, { 'Content-Range': `bytes */${size}` }).end();
        return;
      }
      headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
    }

    headers['Content-Length'] = end - start + 1;
    response.writeHead(headers['Content-Range'] ? 206 : 200, headers);
    if (request.method === 'HEAD') response.end();
    else {
      const stream = createReadStream(file, { start, end });
      stream.on('error', () => response.destroy());
      response.on('close', () => stream.destroy());
      stream.pipe(response);
    }
  } catch (error) {
    if (!response.headersSent) response.writeHead(error.code === 'ENOENT' ? 404 : 400);
    response.end();
  }
});

function openPage() {
  if (process.argv.includes('--open')) {
    execFile('rundll32.exe', ['url.dll,FileProtocolHandler', address], { windowsHide: true });
  }
}

server.on('error', async (error) => {
  if (error.code !== 'EADDRINUSE') throw error;
  try {
    const page = await fetch(address, { signal: AbortSignal.timeout(2000) });
    if (page.ok && (await page.text()).includes('src="/portfolio.js"')) {
      console.log(`Ridge is already running at ${address}`);
      openPage();
      return;
    }
  } catch {
    // The port can be occupied by a service that does not speak HTTP.
  }
  console.error(`Port ${port} is already in use.`);
  process.exitCode = 1;
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Ridge is running at ${address}`);
  openPage();
});
