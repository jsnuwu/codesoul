import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createVite } from 'vite';

const repo = new URL('../../', import.meta.url);

async function serveGame(build) {
  const directory=new URL(build?'dist/':'./',repo);
  const vite=build?null:await createVite({
    root:fileURLToPath(repo),server:{middlewareMode:true,ws:false,hmr:false},appType:'custom'
  });
  const page=await readFile(new URL('index.html',directory),'utf8');
  const prepared=build?page:await vite.transformIndexHtml('/game.html',
    page.replace('./src/app/main.js','/scripts/playtest/observer.mjs'))
    .then(html=>html.replace(/<script type="module" src="\/@vite\/client"><\/script>/,''));
  const server=createServer(async (request,response)=>{
    const path=new URL(request.url,'http://127.0.0.1').pathname;
    if(path==='/game.html' || path==='/index.html'){
      response.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(prepared);
      return;
    }
    if(vite){vite.middlewares(request,response,()=>response.writeHead(404).end());return;}
    if(!/^\/assets\/[\w.-]+$/.test(path)){response.writeHead(404).end();return;}
    const extension=path.split('.').at(-1);
    const types={js:'text/javascript',css:'text/css',woff2:'font/woff2',wav:'audio/wav',png:'image/png'};
    try{
      const data=await readFile(new URL(path.slice(1),directory));
      response.writeHead(200,{'Content-Type':types[extension]??'application/octet-stream'}).end(data);
    }catch{response.writeHead(404).end();}
  });
  server.once('close',()=>vite?.close());
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { server, url: 'http://127.0.0.1:' + server.address().port + '/game.html' };
}

export async function openBrowser({ width, height, binary, noSandbox, build = false, forceSoftwareWebGL = false, commandTimeout = 25000 }) {
  const { server, url } = await serveGame(build);
  const profile = await mkdtemp(join(tmpdir(), 'codesoul-playtest-'));
  const flags = ['--headless', '--no-first-run', '--no-default-browser-check', '--disable-dev-shm-usage', '--no-proxy-server', '--mute-audio',
    '--disable-background-timer-throttling', '--remote-debugging-port=0', '--user-data-dir=' + profile];
  if (noSandbox) flags.push('--no-sandbox');
  if (forceSoftwareWebGL) flags.push('--enable-unsafe-swiftshader', '--use-angle=swiftshader-webgl');
  else flags.push('--disable-gpu');
  const browser = spawn(binary, flags, { stdio: ['ignore', 'ignore', 'pipe'] });
  const pending = new Map(), pages = new Map();
  let nextId = 0, stderr = '', failure, socket;
  function failed(error) {
    failure = error;
    for (const { reject, timer } of pending.values()) {
      clearTimeout(timer);
      reject(error);
    }
    pending.clear();
  }
  browser.once('error', failed);
  browser.once('exit', code => failed(new Error('Chromium beendet (' + code + ') ' + stderr.trim())));
  browser.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-1800); });
  async function close() {
    socket?.close();
    if (browser.pid && browser.exitCode === null && browser.signalCode === null) {
      const exited = once(browser, 'exit').catch(() => {});
      browser.kill('SIGTERM');
      const timer = setTimeout(() => browser.kill('SIGKILL'), 1500);
      await exited;
      clearTimeout(timer);
    }
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    await rm(profile, { recursive: true, force: true, maxRetries: 3 });
  }
  try {
    let endpoint;
    const deadline = Date.now() + Math.max(commandTimeout, 45000);
    while (!failure && !endpoint && Date.now() < deadline) {
      const activePort = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(error => {
        if (error.code !== 'ENOENT') throw error;
        return '';
      });
      const [port, path] = activePort.trim().split('\n');
      if (/^\d+$/.test(port) && path?.startsWith('/devtools/browser/')) endpoint = 'ws://127.0.0.1:' + port + path;
      else await new Promise(resolve => setTimeout(resolve, 40));
    }
    if (!endpoint) throw failure ?? new Error('Chromium meldet keinen lokalen Debug-Port. ' + stderr.trim());
    socket = new WebSocket(endpoint);
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Chromium öffnet keine Debug-Verbindung.')), commandTimeout);
      socket.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
      socket.addEventListener('error', () => {
        clearTimeout(timer);
        reject(new Error('Chromium lehnt die Debug-Verbindung ab. ' + stderr.trim()));
      }, { once: true });
    });
  } catch (error) {
    await close();
    throw error;
  }
  socket.addEventListener('close', () => failed(new Error('Chromium hat die Debug-Verbindung geschlossen. ' + stderr.trim())));
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    const waiting = pending.get(message.id);
    if (waiting) {
      clearTimeout(waiting.timer);
      pending.delete(message.id);
      if (message.error) waiting.reject(new Error(message.error.message));
      else waiting.resolve(message.result);
    } else if (message.method === 'Runtime.exceptionThrown') {
      const detail = message.params.exceptionDetails;
      pages.get(message.sessionId)?.push((detail.exception?.description ?? detail.text).split('\n')[0]);
    }
  });
  function send(method, params = {}, sessionId) {
    if (failure) return Promise.reject(failure);
    return new Promise((resolve, reject) => {
      const id = ++nextId;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error('Chromium antwortet nicht auf ' + method));
      }, commandTimeout);
      pending.set(id, { resolve, reject, timer });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }
  return {
    async page({ search = '', disableWebGL = false } = {}) {
      const context = await send('Target.createBrowserContext').catch(() => null);
      const browserContextId = context?.browserContextId;
      let targetId;
      const dispose = () => browserContextId
        ? send('Target.disposeBrowserContext', { browserContextId })
        : targetId ? send('Target.closeTarget', { targetId }) : Promise.resolve();
      try {
        ({ targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId }));
        const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
        const call = (method, params) => send(method, params, sessionId);
        const errors = [];
        pages.set(sessionId, errors);
        const evaluate = async (fn, ...args) => {
          const result = await call('Runtime.evaluate', {
            expression: '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')',
            returnByValue: true, awaitPromise: true
          });
          if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
          return result.result.value;
        };
        await call('Runtime.enable');
        await call('Page.enable');
        if (!browserContextId)
          await call('Storage.clearDataForOrigin', { origin: new URL(url).origin, storageTypes: 'all' });
        await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
        if (disableWebGL) await call('Page.addScriptToEvaluateOnNewDocument', { source: `
          const getContext = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function(type, ...options) {
            return type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl'
              ? null : getContext.call(this, type, ...options);
          };
        ` });
        await call('Page.navigate', { url: url + search });
        let ready = false;
        for (let attempt = 0; attempt < 75 && !ready; attempt++) {
          ready = await evaluate(build ? () => Boolean(document.querySelector('#result:not([hidden]) .primary[data-wake]')) :
            () => Boolean(window.playtest)).catch(() => false);
          if (!ready) await new Promise(resolve => setTimeout(resolve, 40));
        }
        if (!ready) throw new Error('Das Spiel ist nicht gestartet. ' + errors.join(' | '));
        return {
          errors,
          evaluate,
          read: () => evaluate(() => window.playtest.observe()),
          advance: (ms) => evaluate(ms => window.playtest.advance(ms), ms),
          async click(selector) {
            const point = await evaluate(selector => {
              const node = document.querySelector(selector);
              if (!node || node.disabled || node.closest('[hidden]')) return null;
              node.scrollIntoView({ block: 'center' });
              const rect = node.getBoundingClientRect();
              const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
              return node.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
            }, selector);
            if (!point) throw new Error('Bedienelement nicht erreichbar: ' + selector);
            await call('Input.dispatchMouseEvent', { ...point, type: 'mousePressed', button: 'left', clickCount: 1 });
            await call('Input.dispatchMouseEvent', { ...point, type: 'mouseReleased', button: 'left', clickCount: 1 });
          },
          async keys(keys, ms) {
            const codes = { ' ': ['Space',32], Escape:['Escape',27], Shift:['ShiftLeft',16] };
            const input = (key, type) => call('Input.dispatchKeyEvent', {
              type, key, code: codes[key]?.[0] ?? 'Key' + key.toUpperCase(),
              windowsVirtualKeyCode: codes[key]?.[1] ?? key.toUpperCase().charCodeAt(0)
            });
            for (const key of keys) await input(key, 'keyDown');
            try { return await evaluate(ms => window.playtest.advance(ms), ms); }
            finally {
              for (const key of [...keys].reverse()) await input(key, 'keyUp');
            }
          },
          async screenshot() {
            await call('Page.bringToFront');
            const { data } = await call('Page.captureScreenshot', { format: 'png' });
            return Buffer.from(data, 'base64');
          },
          async close() {
            pages.delete(sessionId);
            await dispose();
          }
        };
      } catch (error) {
        await dispose().catch(() => {});
        throw error;
      }
    },
    close
  };
}
