// Minimal static file server for the Clock workspace — serves index.html,
// cameras.html, remote.html and the audio files over LAN on :8787 (and
// :8788 https if certs/remote.crt+key exist — needed for phone-mic recording).
// Also exposes /api/cam/<device>/<on|off|status> to flip a tablet between
// the kiosk clock and the DroidCam stream (same logic as camera.sh), and
// /api/dev/<device|all>/<action> remote-control endpoints: status, mute,
// unmute, vol (?set=0-15 or ?dir=up|down), buzz (?tone=<id> — see /api/tones),
// say (TTS), voice (audio upload), reload. Non-volume actions
// are injected into the running clock WebView over adb CDP — no app changes.
// Run: node server.js  (keeps running while PC is on; restart if PC reboots)
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const net = require('net');
const os = require('os');
const { execFile, spawn } = require('child_process');

const ROOT = __dirname;
const PORT = 8787;
const TLS_PORT = 8788;

// LAN IP the tablets should fetch audio from — resolved per call so a DHCP
// change doesn't silently break playback. Prefers the 192.168.0.x subnet.
function lanIp() {
  const all = [];
  for (const name of Object.keys(os.networkInterfaces()))
    for (const a of os.networkInterfaces()[name] || [])
      if (a.family === 'IPv4' && !a.internal) all.push(a.address);
  return all.find(ip => /^192\.168\.0\./.test(ip)) ||
         all.find(ip => /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)) ||
         '127.0.0.1';
}
const ADB = 'C:\\Users\\eng_a\\Android\\Sdk\\platform-tools\\adb.exe';
const DEVICES = { 'living-up': '192.168.0.34:5555', 'living-down': '192.168.0.126:5555' };
const CLOCK_PKG = 'com.prayerclock.flipclock.debug';
const CLOCK_ACT = CLOCK_PKG + '/com.prayerclock.flipclock.MainActivity';
const CAM_PKG = 'com.dev47apps.droidcam';
const CAM_ACT = CAM_PKG + '/.DroidCam';
const busy = {};

// --- remote-control state ---
// One fixed local forward port per device (adb forward is idempotent).
const CDP_PORTS = { 'living-up': 9333, 'living-down': 9334 };
const VOICE_DIR = path.join(ROOT, 'voice');
const STATE_FILE = path.join(ROOT, 'remote-state.json');
const CERT_DIR = path.join(ROOT, 'certs');
const TTS_PS1 = path.join(ROOT, 'tts.ps1');
const PWSH = 'powershell.exe';
fs.mkdirSync(VOICE_DIR, { recursive: true });
let remoteState = { volumes: {} };
try { remoteState = Object.assign({ volumes: {} }, JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'))); } catch (e) {}
const saveState = () => { try { fs.writeFileSync(STATE_FILE, JSON.stringify(remoteState)); } catch (e) {} };

const sleep = ms => new Promise(r => setTimeout(r, ms));
const run = (args, timeout = 20000) => new Promise((res, rej) =>
  execFile(ADB, args, { timeout, windowsHide: true },
    (e, so, se) => e ? rej(new Error((se || e.message).trim())) : res(so)));
const shell = (dev, cmd) => run(['-s', dev, 'shell', cmd]);
const pidOf = ep => shell(ep, 'pidof ' + CLOCK_PKG).then(s => s.trim());

async function camOn(dev) {
  await run(['connect', dev]);
  await shell(dev, 'am force-stop ' + CLOCK_PKG);
  await shell(dev, 'input keyevent 224; input keyevent 82'); // wake + dismiss keyguard
  await sleep(1000);
  await shell(dev, 'am start -n ' + CAM_ACT);
  await sleep(4000);
  // device can re-lock while the app starts — wake + unlock again so DroidCam's
  // server actually binds (it won't listen while the keyguard is up)
  await shell(dev, 'input keyevent 224; input keyevent 82');
  await sleep(500);
  await shell(dev, 'input tap 1014 84; sleep 1.5; input tap 600 1013'); // pick Front camera
}

async function camOff(dev) {
  await run(['connect', dev]);
  await shell(dev, 'am force-stop ' + CAM_PKG + '; am start -n ' + CLOCK_ACT);
  await sleep(5000);
  await shell(dev, 'state=$(dumpsys activity | grep -o "mLockTaskModeState=[A-Z_]*" | head -1 | cut -d= -f2); ' +
    'if [ "$state" != "PINNED" ]; then ' +
    't=$(dumpsys activity activities | grep -oE "MainActivity t[0-9]+" | head -1 | grep -oE "[0-9]+"); ' +
    '[ -n "$t" ] && am task lock $t; fi');
}

async function camStatus(dev) {
  await run(['connect', dev]);
  const fg = await shell(dev, 'dumpsys activity activities | grep ResumedActivity');
  const lockOut = await shell(dev, 'dumpsys activity | grep -o "mLockTaskModeState=[A-Z_]*" | head -1');
  const mode = /dev47apps/.test(fg) ? 'camera' : /prayerclock/.test(fg) ? 'clock' : 'other';
  const lock = /PINNED|LOCKED/.test(lockOut) ? lockOut.trim().split('=').pop() : 'NONE';
  return { mode, lock };
}

// ---------------- remote control over adb + CDP ----------------

const httpJson = url => new Promise((res, rej) =>
  http.get(url, r => {
    let b = ''; r.on('data', c => b += c);
    r.on('end', () => { try { res(JSON.parse(b)); } catch (e) { rej(e); } });
  }).on('error', rej));

// Tiny WebSocket client — just enough to send Runtime.evaluate and read the
// result frame back. No deps.
function wsEval(wsUrl, expression, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const u = new URL(wsUrl);
    const key = crypto.randomBytes(16).toString('base64');
    const sock = net.connect(Number(u.port), u.hostname);
    let shaking = true, buf = Buffer.alloc(0), done = false;
    const finish = (err, val) => {
      if (done) return; done = true;
      clearTimeout(timer); sock.destroy();
      err ? reject(err) : resolve(val);
    };
    const timer = setTimeout(() => finish(new Error('ws timeout')), timeoutMs);
    sock.on('error', e => finish(e));
    sock.on('connect', () => {
      sock.write(`GET ${u.pathname} HTTP/1.1\r\nHost: ${u.host}\r\nUpgrade: websocket\r\n` +
        `Connection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
    });
    const sendFrame = (opcode, payload) => {
      const mask = crypto.randomBytes(4);
      let header;
      if (payload.length < 126) { header = Buffer.from([0x80 | opcode, 0x80 | payload.length]); }
      else if (payload.length < 65536) { header = Buffer.alloc(4); header[0] = 0x80 | opcode; header[1] = 0xFE; header.writeUInt16BE(payload.length, 2); }
      else { header = Buffer.alloc(10); header[0] = 0x80 | opcode; header[1] = 0xFF; header.writeBigUInt64BE(BigInt(payload.length), 2); }
      const masked = Buffer.from(payload);
      for (let k = 0; k < masked.length; k++) masked[k] ^= mask[k & 3];
      sock.write(Buffer.concat([header, mask, masked]));
    };
    sock.on('data', d => {
      buf = Buffer.concat([buf, d]);
      if (shaking) {
        const i = buf.indexOf('\r\n\r\n');
        if (i < 0) return;
        if (!/ 101 /.test(buf.slice(0, i).toString())) return finish(new Error('ws handshake failed'));
        buf = buf.slice(i + 4);
        shaking = false;
        sendFrame(1, Buffer.from(JSON.stringify({
          id: 1, method: 'Runtime.evaluate',
          params: { expression, returnByValue: true, awaitPromise: true }
        })));
      }
      while (!shaking) {
        if (buf.length < 2) return;
        let len = buf[1] & 0x7f, off = 2;
        if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
        else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
        if (buf.length < off + len) return;
        const op = buf[0] & 0x0f, body = buf.slice(off, off + len);
        buf = buf.slice(off + len);
        if (op === 9) { sendFrame(0xA, body); continue; }       // ping -> pong
        if (op === 8) return finish(new Error('ws closed by page'));
        if (op !== 1) continue;
        try {
          const msg = JSON.parse(body.toString());
          if (msg.id !== 1) continue;
          if (msg.error) return finish(new Error(JSON.stringify(msg.error)));
          const r = msg.result || {};
          if (r.exceptionDetails) return finish(new Error('js exception'));
          return finish(null, r.result ? r.result.value : undefined);
        } catch (e) { /* keep buffering */ }
      }
    });
  });
}

// Evaluate JS inside the running clock page on a tablet.
async function cdpEval(name, expression) {
  const ep = DEVICES[name];
  await run(['connect', ep]);
  const pid = await pidOf(ep);
  if (!pid) throw new Error('clock app not running');
  const port = CDP_PORTS[name];
  await run(['-s', ep, 'forward', 'tcp:' + port, 'localabstract:webview_devtools_remote_' + pid]);
  const targets = await httpJson(`http://127.0.0.1:${port}/json`);
  const page = targets.find(t => t.type === 'page' && /index\.html/.test(t.url)) ||
               targets.find(t => t.type === 'page');
  if (!page) throw new Error('no debuggable page');
  return wsEval(page.webSocketDebuggerUrl, expression);
}

// ---------------- iPad (iOS) over pymobiledevice3 + Web Inspector ----------
// ipad-mini3 (iOS 12) exposes its Safari/WebClip pages through a local CDP
// bridge: `pymobiledevice3 webinspector cdp --port <n> --mobdev2` over the
// device's Wi-Fi lockdown channel. iOS 12 has no Remote Automation toggle, but
// plain Web Inspector still gives full Page.navigate / Runtime.evaluate — the
// same trick as the Android WebView CDP path above. ensureIosBridge() (bottom
// of file) keeps the bridge alive and the DeveloperDiskImage mounted.
// Invoke pymobiledevice3 as a python module rather than the .exe pip shim —
// the shim re-launches python.exe as a grandchild which does NOT inherit the
// hidden-window flag, flashing a console window on every poll.
const PMD3_PY = 'C:\\Python314\\python.exe';
const PMD3_PREFIX = ['-m', 'pymobiledevice3'];
const IOS_DEVICES = { 'ipad-mini3': { cdpPort: 9223, udid: 'aa3f1fdcb76ee7c7e808e162d388316d9b3b1a37' } };
const DDI_DIR = path.join(ROOT, 'ddi', '12.4 (16G73)');
const IOS_LOG = path.join(ROOT, 'ios-cdp.log');
const iosProcs = {};
const isIos = name => !!IOS_DEVICES[name];

const pmd3 = (args, timeout = 20000) => new Promise((res, rej) =>
  execFile(PMD3_PY, [...PMD3_PREFIX, ...args], { timeout, windowsHide: true },
    (e, so, se) => e ? rej(new Error((se || e.message).trim())) : res(so)));

// The mobdev2 (Wi-Fi) lockdown session drops every few minutes while the USB
// session is stable — prefer USB when the cable is attached, fall back to
// bonjour transport when the iPad lives on its wall charger.
const iosOnUsb = name =>
  pmd3(['usbmux', 'list'], 8000).then(o => o.includes(IOS_DEVICES[name].udid)).catch(() => false);

async function spawnIosBridge(name) {
  const port = IOS_DEVICES[name].cdpPort;
  const args = ['webinspector', 'cdp', '--port', String(port)];
  if (!(await iosOnUsb(name))) args.push('--mobdev2');
  if (iosProcs[name]) { try { iosProcs[name].kill(); } catch (e) {} }
  const out = fs.openSync(IOS_LOG, 'a');
  const proc = spawn(PMD3_PY, [...PMD3_PREFIX, ...args],
    { detached: true, stdio: ['ignore', out, out], windowsHide: true });
  fs.closeSync(out);
  proc.unref();
  proc.on('exit', () => { if (iosProcs[name] === proc) iosProcs[name] = null; });
  iosProcs[name] = proc;
}

const iosTargets = name =>
  httpJson(`http://127.0.0.1:${IOS_DEVICES[name].cdpPort}/json`);

const iosPage = async name => {
  const targets = await iosTargets(name);
  return targets.find(t => t.type === 'page' && /index\.html|:8787\//.test(t.url || '')) ||
         targets.find(t => t.type === 'page') || null;
};

// Inject JS into whatever page is open on the iPad — a Safari tab or the
// fullscreen Flip Clock web clip both surface as 'page' targets.
async function iosEval(name, expression) {
  let page = await iosPage(name).catch(() => null);
  if (!page) {           // bridge may have just died — one respawn + retry
    await spawnIosBridge(name);
    await sleep(3000);
    page = await iosPage(name).catch(() => null);
  }
  if (!page) throw new Error('no inspectable page — open the Flip Clock app on the iPad');
  return wsEval(page.webSocketDebuggerUrl, expression);
}

// Reachability for status/fanOut — USB lockdown first, then Wi-Fi lockdown.
async function iosOnline(name) {
  if (await iosOnUsb(name)) return true;
  try {
    await pmd3(['lockdown', 'get', 'com.apple.mobile.wireless_lockdown', '--mobdev2'], 15000);
    return true;
  } catch (e) { return false; }
}

async function iosStatus(name) {
  if (!(await iosOnline(name))) return { online: false };
  const page = await iosPage(name).catch(() => null);
  return {
    online: true,
    clockRunning: !!(page && /index\.html|:8787\//.test(page.url || '')),
    fg: page ? page.url : 'no inspectable page (asleep or Safari closed)',
  };
}

const evalOn = (name, expr) => isIos(name) ? iosEval(name, expr) : cdpEval(name, expr);

// Buzz tones — all synthesized with WebAudio on the tablet (no files, no
// cleartext fetches). A tone is a list of notes:
//   {f: start Hz, f2: end Hz (optional ramp), t: start sec, d: dur sec,
//    w: wave type (sine/square/triangle/sawtooth), v: peak gain 0-1}
// GET /api/tones exposes this map so remote.html can render buttons and
// preview the exact same notes on the phone.
const TONES = {
  beep: {
    label: 'Beep',
    notes: [0, .5, 1, 1.5, 2].map((t, i) => ({ f: i % 2 ? 988 : 784, t, d: .38, w: 'square', v: .9 })),
  },
  siren: {
    label: 'Siren',
    notes: [0, .8, 1.6].flatMap(t => [
      { f: 620, f2: 1240, t, d: .38, w: 'sawtooth', v: .5 },
      { f: 1240, f2: 620, t: t + .38, d: .38, w: 'sawtooth', v: .5 },
    ]),
  },
  doorbell: {
    label: 'Doorbell',
    notes: [
      { f: 660, t: 0, d: .7, w: 'sine', v: .9 },
      { f: 440, t: .55, d: 1.0, w: 'sine', v: .9 },
    ],
  },
  chime: {
    label: 'Chime',
    notes: [523, 659, 784, 1047].map((f, i) => ({ f, t: i * .18, d: .8, w: 'sine', v: .6 })),
  },
  alarm: {
    label: 'Alarm',
    notes: [0, .24, .48, .72, .96, 1.2, 1.44, 1.68].map((t, i) => ({ f: i % 2 ? 1200 : 1500, t, d: .16, w: 'square', v: .5 })),
  },
  ring: {
    label: 'Ring',
    notes: [0, .18, 1.4, 1.58].flatMap(t => [
      { f: 880, t, d: .15, w: 'triangle', v: .6 },
      { f: 933, t, d: .15, w: 'triangle', v: .6 },
    ]),
  },
  blip: {
    label: 'Blip',
    notes: [{ f: 1047, t: 0, d: .3, w: 'sine', v: .8 }],
  },
};

function toneExpr(toneId) {
  const tone = TONES[toneId] || TONES.beep;
  return `(async function(){try{
var C=window.AudioContext||window.webkitAudioContext;
var c=window.__rcCtx||(window.__rcCtx=new C());
if(c.state==='suspended')await c.resume();
var t0=c.currentTime,N=${JSON.stringify(tone.notes)};
N.forEach(function(n){
var o=c.createOscillator(),g=c.createGain();
o.type=n.w||'sine';
o.frequency.setValueAtTime(n.f,t0+n.t);
if(n.f2)o.frequency.exponentialRampToValueAtTime(n.f2,t0+n.t+n.d);
o.connect(g);g.connect(c.destination);
g.gain.setValueAtTime(1e-4,t0+n.t);
g.gain.exponentialRampToValueAtTime(n.v||.8,t0+n.t+.02);
g.gain.exponentialRampToValueAtTime(1e-4,t0+n.t+n.d);
o.start(t0+n.t);o.stop(t0+n.t+n.d+.05)});
var f=document.createElement('div');
f.style.cssText='position:fixed;inset:0;background:#fff;opacity:.7;z-index:2147483647;pointer-events:none';
document.body.appendChild(f);setTimeout(function(){f.remove()},200);
setTimeout(function(){var f2=f.cloneNode();document.body.appendChild(f2);setTimeout(function(){f2.remove()},200)},600);
setTimeout(function(){var f3=f.cloneNode();document.body.appendChild(f3);setTimeout(function(){f3.remove()},200)},1200);
try{navigator.vibrate&&navigator.vibrate([250,80,250])}catch(e){}
return'ok'}catch(e){return'ERR '+e.message}})()`;
}

// Play audio the tablet can't fetch over http (WebView blocks cleartext
// because the app doesn't set usesCleartextTraffic) — pass it as a data URI.
const playExpr = (b64, mime) => `(async function(){try{
var a=new Audio('data:${mime};base64,${b64}');
a.volume=1;await a.play();return'ok'
}catch(e){return'ERR '+(e.name||'')+' '+(e.message||e)}})()`;

const volShell = (ep, tail) =>
  shell(ep, 'cmd media_session volume --stream 3 ' + tail);

async function getVolume(ep) {
  // `media volume` doesn't exist on Android 11; read the dumpsys block.
  const out = await shell(ep, 'dumpsys audio');
  const block = out.split('- STREAM_MUSIC:')[1] || '';
  const m = block.match(/streamVolume:\s*(\d+)/);
  return m ? +m[1] : null;
}

async function adbMap() {
  const out = await run(['devices'], 8000);
  const map = {};
  out.split('\n').forEach(l => {
    const m = l.match(/^(\S+)\s+(device|offline|unauthorized)/);
    if (m) map[m[1]] = m[2];
  });
  return map;
}

async function devOnline(name) {
  if (isIos(name)) return iosOnline(name);
  const ep = DEVICES[name];
  let map = {};
  try { map = await adbMap(); } catch (e) {}
  if (map[ep] === 'device') return true;
  console.log(name, 'not in device list, reconnecting…');
  // missing, offline or unauthorized — one capped reconnect try
  try { await run(['connect', ep], 6000); map = await adbMap(); } catch (e) {}
  return map[ep] === 'device';
}

async function devStatus(name) {
  if (isIos(name)) return iosStatus(name);
  const ep = DEVICES[name];
  if (!(await devOnline(name))) return { online: false };
  const [pid, vol, fg] = await Promise.all([
    pidOf(ep).catch(() => ''),
    getVolume(ep).catch(() => null),
    shell(ep, 'dumpsys activity activities | grep ResumedActivity').catch(() => ''),
  ]);
  return {
    online: true,
    clockRunning: !!pid,
    muted: vol === 0,
    volume: vol,
    fg: /dev47apps/.test(fg) ? 'camera' : /prayerclock/.test(fg) ? 'clock' : 'other',
  };
}

async function devMute(name) {
  if (isIos(name)) throw new Error('volume control is not supported on iOS');
  const ep = DEVICES[name];
  await run(['connect', ep]);
  const was = await getVolume(ep);
  if (was != null && was > 0) { remoteState.volumes[name] = was; saveState(); }
  await volShell(ep, '--set 0');
  return { muted: true, was };
}

async function devUnmute(name) {
  if (isIos(name)) throw new Error('volume control is not supported on iOS');
  const ep = DEVICES[name];
  await run(['connect', ep]);
  const vol = remoteState.volumes[name] || 14;
  await volShell(ep, '--set ' + vol);
  delete remoteState.volumes[name]; saveState();
  return { muted: false, volume: vol };
}

async function devVolume(name, set, dir) {
  if (isIos(name)) throw new Error('volume control is not supported on iOS');
  const ep = DEVICES[name];
  await run(['connect', ep]);
  let target;
  if (set != null && set !== '') {
    target = Math.round(+set);
    if (!isFinite(target)) throw new Error('set must be a number 0-15');
  } else if (dir === 'up' || dir === 'down') {
    const cur = await getVolume(ep);
    target = (cur == null ? 7 : cur) + (dir === 'up' ? 1 : -1);
  } else {
    throw new Error('set=N or dir=up|down required');
  }
  target = Math.max(0, Math.min(15, target));
  await volShell(ep, '--set ' + target);
  return { volume: target, muted: target === 0 };
}

// Natural TTS via edge-tts (Microsoft neural voices, no API key needed).
// Arabic script auto-selects an Egyptian neural voice; anything else gets a
// conversational English one. Override either with ?voice=<edge-voice-id>.
const EDGE_TTS = 'edge-tts';
const VOICES = { ar: 'ar-EG-SalmaNeural', en: 'en-US-AvaNeural' };
const ARABIC_RE = /[\u0600-\u06FF]/;

const edgeTts = (textFile, voice, outFile) => new Promise((res, rej) =>
  execFile(EDGE_TTS, ['--voice', voice, '--file', textFile, '--write-media', outFile],
    { timeout: 30000, windowsHide: true },
    (e, so, se) => e ? rej(new Error((se || e.message).trim())) : res(outFile)));

const ttsWav = (textFile, outFile) => new Promise((res, rej) =>
  execFile(PWSH, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', TTS_PS1,
    '-TextFile', textFile, '-OutFile', outFile],
    { timeout: 30000, windowsHide: true },
    (e, so, se) => e ? rej(new Error((se || e.message).trim())) : res(outFile)));

async function devSay(name, text, voiceName) {
  const tag = Date.now() + '-' + name;
  const txt = path.join(VOICE_DIR, tag + '.txt');
  fs.writeFileSync(txt, text, 'utf8');
  const voice = voiceName || (ARABIC_RE.test(text) ? VOICES.ar : VOICES.en);
  let mime, file;
  try {
    file = path.join(VOICE_DIR, tag + '.mp3');
    await edgeTts(txt, voice, file);
    mime = 'audio/mpeg';
  } catch (e) {
    // offline / edge-tts missing — SAPI WAV fallback (English only)
    fs.unlink(file, () => {});
    file = path.join(VOICE_DIR, tag + '.wav');
    await ttsWav(txt, file);
    mime = 'audio/wav';
  }
  fs.unlink(txt, () => {});
  const b64 = fs.readFileSync(file).toString('base64');
  const r = await evalOn(name, playExpr(b64, mime));
  return { played: r === 'ok' ? true : r, voice, clip: '/voice/' + path.basename(file) };
}

const EXT_FOR = {
  'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3',
  'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/x-wav': 'wav',
  'audio/3gpp': '3gp', 'audio/aac': 'aac', 'video/webm': 'webm',
};

// Play a YouTube / YouTube Music link on a tablet: server extracts the audio
// with yt-dlp (mp3 via ffmpeg), then pushes it into the clock WebView as a
// data URI — same trick as voice clips, so the clock app keeps running.
const YT_DLP = 'C:\\Python314\\Scripts\\yt-dlp.exe';
const FFMPEG_DIR = 'C:\\ProgramData\\chocolatey\\bin';

const ytDlp = (args, timeout = 120000) => new Promise((res, rej) =>
  execFile(YT_DLP, args, { timeout, windowsHide: true },
    (e, so, se) => e ? rej(new Error((se || e.message).trim() || 'yt-dlp failed')) : res(so)));

const ytPlayExpr = b64 => `(async function(){try{
if(window.__yt){try{window.__yt.pause();window.__yt=null}catch(e){}}
var a=new Audio('data:audio/mpeg;base64,${b64}');
window.__yt=a;a.volume=1;await a.play();return'ok'
}catch(e){return'ERR '+(e.name||'')+' '+(e.message||e)}})()`;

const ytStopExpr = `(function(){try{if(window.__yt){window.__yt.pause();window.__yt=null;return'ok'}return'nothing playing'}catch(e){return'ERR '+e.message}})()`;

async function devYt(name, url) {
  if (!/^https?:\/\/\S+$/i.test(url)) throw new Error('need a full http(s) link');
  const tag = Date.now() + '-' + name;
  const tmpl = path.join(VOICE_DIR, tag);
  await ytDlp(['-x', '--audio-format', 'mp3', '--audio-quality', '5',
    '--no-playlist',
    '--ffmpeg-location', FFMPEG_DIR, '-o', tmpl, url]);
  const file = tmpl + '.mp3';
  if (!fs.existsSync(file)) throw new Error('audio extraction failed');
  if (fs.statSync(file).size > 15 * 1024 * 1024) { fs.unlinkSync(file); throw new Error('audio too large (>15MB)'); }
  const title = await ytDlp(['--no-playlist', '--skip-download',
    '--print', '%(title)s', url], 30000).then(s => s.trim()).catch(() => '');
  const b64 = fs.readFileSync(file).toString('base64');
  const r = await evalOn(name, ytPlayExpr(b64));
  return { played: r === 'ok' ? true : r, title, clip: '/voice/' + path.basename(file) };
}

function readBody(req, limit = 15 * 1024 * 1024) {
  return new Promise((res, rej) => {
    const chunks = []; let n = 0;
    req.on('data', c => { n += c.length; if (n > limit) { rej(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => res(Buffer.concat(chunks)));
    req.on('error', rej);
  });
}

// Fan an action out to one device or 'all'. Returns per-device results.
async function fanOut(name, fn) {
  const names = name === 'all' ? Object.keys(DEVICES).concat(Object.keys(IOS_DEVICES)) : [name];
  const out = {};
  await Promise.allSettled(names.map(n =>
    Promise.resolve()
      .then(async () => {
        if (!(await devOnline(n))) throw new Error('device offline');
        return fn(n);
      })
      .then(r => { out[n] = Object.assign({ ok: true }, typeof r === 'object' && r !== null ? r : { result: r }); })
      .catch(e => { out[n] = { ok: false, error: String(e.message || e) }; })
  ));
  return out;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.webm': 'audio/webm', '.3gp': 'audio/3gpp', '.aac': 'audio/aac', '.txt': 'text/plain; charset=utf-8',
  '.apk': 'application/vnd.android.package-archive',
  '.crt': 'application/x-x509-ca-cert', '.cer': 'application/x-x509-ca-cert'
};

// --- desk dashboard (dashboard.html) ---
// Planner Hub runs as a local HTTP MCP server; proxy tools/call so the
// dashboard page can list/complete tasks without touching Graph creds.
const HUB_MCP = 'http://127.0.0.1:8378/mcp';
const OPS_DIR = path.join(ROOT, 'ops');
const DASH_CFG = path.join(ROOT, 'dashboard-config.json');
fs.mkdirSync(OPS_DIR, { recursive: true });
const mcpCall = (tool, args) => new Promise((res, rej) => {
  const payload = JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method: 'tools/call',
    params: { name: tool, arguments: args || {} } });
  const rq = http.request(HUB_MCP, { method: 'POST', headers: {
    'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' } }, r => {
    let buf = ''; r.on('data', d => buf += d); r.on('end', () => {
      try {
        const t = buf.trim();
        let j = null;
        if (t.startsWith('{')) j = JSON.parse(t);
        else { const l = t.split('\n').filter(x => x.startsWith('data:')).pop(); if (l) j = JSON.parse(l.slice(5)); }
        if (!j) return rej(new Error('mcp: empty response'));
        if (j.error) return rej(new Error('mcp: ' + JSON.stringify(j.error)));
        const txt = (j.result && j.result.content && j.result.content[0] && j.result.content[0].text) || '';
        try { res(JSON.parse(txt)); } catch (e) { res({ text: txt }); }
      } catch (e) { rej(e); }
    });
  });
  rq.on('error', rej); rq.setTimeout(20000, () => rq.destroy(new Error('mcp timeout')));
  rq.end(payload);
});
// Windows media keys: prefer SMTC (smtc.ps1 → real media session, focus-proof),
// fall back to WScript.Shell SendKeys (global but flaky — depends on which app
// holds the media session / focus).
const MEDIA_KEYS = { playpause: 179, next: 176, prev: 177, volup: 175, voldown: 174, mute: 173 };
const SMTC_ACTIONS = { playpause: 1, next: 1, prev: 1 };
const pcMedia = key => new Promise((res, rej) => {
  const code = MEDIA_KEYS[key];
  if (code == null) return rej(new Error('unknown media key "' + key + '"'));
  const done = () => {
    if (key === 'mute') { remoteState.muted = !remoteState.muted; saveState(); }
    res(key);
  };
  const sendKeys = () => execFile(PWSH, ['-NoProfile', '-Command',
    '(new-object -com wscript.shell).SendKeys([char]' + code + ')'],
    { timeout: 8000, windowsHide: true }, e => e ? rej(new Error(e.message)) : done());
  if (!SMTC_ACTIONS[key]) return sendKeys();
  execFile(PWSH, ['-NoProfile', '-File', path.join(ROOT, 'smtc.ps1'), '-Action', key],
    { timeout: 8000, windowsHide: true }, e => {
      if (!e) return done();          // SMTC delivered — session existed
      sendKeys();                      // no session / error → legacy path
    });
});
// --- mic recording: sounddevice/WASAPI → WAV → ffmpeg AAC → Meetings/Inbox ---
// dshow/openal can't enumerate audio devices on this box; PortAudio can.
const PY = 'C:\\Python314\\python.exe';
const FFMPEG = 'C:\\ProgramData\\chocolatey\\bin\\ffmpeg.exe';
const REC_SCRIPT = path.join(ROOT, 'rec-mic.py');
const REC_INBOX = 'C:\\Users\\eng_a\\OneDrive - KAIZEN ACADEMY PTY LTD\\Meetings\\Inbox';
const REC_TMP = path.join(ROOT, 'tmp');
fs.mkdirSync(REC_TMP, { recursive: true });
let rec = null; // {proc, wav, stopfile, out, startedAt}
const tsName = () => {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
};
function recStart(device) {
  if (rec) return Promise.resolve({ recording: true, elapsed: Math.round((Date.now() - rec.startedAt) / 1000) });
  const stopfile = path.join(REC_TMP, 'rec.stop');
  try { fs.unlinkSync(stopfile); } catch (e) {}
  const wav = path.join(REC_TMP, 'rec-' + Date.now() + '.wav');
  const out = path.join(REC_INBOX, 'Recording ' + tsName() + '.m4a');
  const proc = spawn(PY, [REC_SCRIPT, '--device', device || '', '--out', wav, '--stopfile', stopfile],
    { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let serr = '';
  proc.stderr.on('data', d => serr += d.toString());
  proc.on('exit', () => { if (rec && rec.proc === proc) rec = null; });
  rec = { proc, wav, stopfile, out, startedAt: Date.now(), serr: () => serr };
  return Promise.resolve({ recording: true, out: path.basename(out) });
}
function recStop() {
  if (!rec) return Promise.resolve({ recording: false, error: 'not recording' });
  const r = rec;
  fs.writeFileSync(r.stopfile, 'stop');
  return new Promise(res => {
    r.proc.once('exit', res);
    setTimeout(() => { try { r.proc.kill(); } catch (e) {} res(); }, 5000);
  }).then(() => recFinalise(r.wav, path.basename(r.out)))
    .then(g => {
      try { fs.unlinkSync(r.wav); } catch (e) {}
      return Object.assign({ recording: false }, g);
    })
    .catch(e => { throw new Error(e.message + ' ' + (r.serr() || '')); });
}

const dashConfig = () => JSON.parse(fs.readFileSync(DASH_CFG, 'utf8'));
const dashPanels = cfg => {
  const out = [];
  (cfg.panels || []).forEach(p => out.push(p));
  (cfg.pages || []).forEach(pg => (pg.panels || []).forEach(p => out.push(p)));
  return out;
};
const dashButton = id => {
  for (const pan of dashPanels(dashConfig()))
    if (pan.type === 'buttons')
      for (const b of pan.buttons || []) if (b.id === id) return b;
  return null;
};

// --- desk-deck helpers ---
// Now Playing: Windows SMTC via PowerShell (cached — spawning PS each poll is wasteful).
const NOWPLAY_PS1 = path.join(ROOT, 'nowplaying.ps1');
let npCache = { at: 0, data: { status: 'none' } };
const nowPlaying = () => {
  if (Date.now() - npCache.at < 6000) return Promise.resolve(npCache.data);
  return new Promise(res =>
    execFile(PWSH, ['-NoProfile', '-File', NOWPLAY_PS1], { timeout: 12000, windowsHide: true }, (e, so) => {
      let j = { status: 'none' };
      if (!e && so) { try { j = JSON.parse(so.trim()); } catch (x) {} }
      npCache = { at: Date.now(), data: j };
      res(j);
    }));
};
// Away: sleep both clock tablets (keyevent 26 = power) then lock this PC.
const away = () => Promise.allSettled(['192.168.0.34:5555', '192.168.0.126:5555']
  .map(ep => run(['connect', ep], 6000).then(() => shell(ep, 'input keyevent 26'))))
  .then(r => { spawn('rundll32.exe user32.dll,LockWorkStation', { shell: true, detached: true, stdio: 'ignore', windowsHide: true }).unref();
    return { slept: r.filter(x => x.status === 'fulfilled').length }; });
// Recording gate: keep silence/tests out of Meetings\Inbox → n8n → Notion.
// <3s or mean volume below -70dB → quarantined under tmp/quarantine instead.
const FFPROBE = 'C:\\ProgramData\\chocolatey\\bin\\ffprobe.exe';
const QUAR = path.join(REC_TMP, 'quarantine');
fs.mkdirSync(QUAR, { recursive: true });
const ffprobeDur = f => new Promise(res =>
  execFile(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f],
    { timeout: 10000, windowsHide: true }, (e, so) => res(parseFloat(so) || 0)));
const volDetect = f => new Promise(res =>
  execFile(FFMPEG, ['-i', f, '-af', 'volumedetect', '-f', 'null', '-'],
    { timeout: 20000, windowsHide: true }, (e, so, se) => {
      const m = (se || '').match(/mean_volume:\s*(-?[\d.]+)/);
      res(m ? parseFloat(m[1]) : 0);
    }));
// finalise a finished source file → Inbox m4a, unless too short/silent → quarantine.
async function recFinalise(srcWav, outName) {
  const dur = await ffprobeDur(srcWav);
  const out = path.join(REC_INBOX, outName);
  await new Promise((res, rej) =>
    execFile(FFMPEG, ['-y', '-i', srcWav, '-c:a', 'aac', '-b:a', '96k', out],
      { windowsHide: true, timeout: 30000 }, e => e ? rej(new Error('ffmpeg: ' + e.message)) : res()));
  const meanDb = await volDetect(out);
  if (dur < 3 || meanDb < -70) {
    const q = path.join(QUAR, outName);
    try { fs.renameSync(out, q); } catch (e) {}
    return { skipped: dur < 3 ? 'too short' : 'silent', file: path.basename(q) };
  }
  fanOut('all', n => evalOn(n, toneExpr('blip'))).catch(() => {});
  return { saved: path.basename(out) };
}

// --- calendar (Google secret-iCal, read-only) ---
// dashboard-config.json: "calendar": {"icalUrl": "https://calendar.google.com/.../basic.ics"}
const fetchText = url => new Promise((res, rej) => {
  const lib = url.startsWith('https') ? https : http;
  lib.get(url, { timeout: 15000 }, r => {
    if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location)
      return fetchText(r.headers.location).then(res, rej);
    let b = ''; r.on('data', d => b += d); r.on('end', () => res(b));
  }).on('error', rej);
});
const tzOffsetMs = (tz, utcMs) => {
  const parts = {};
  new Intl.DateTimeFormat('en-US', { timeZone: tz, hour12: false, year: 'numeric', month: '2-digit',
    day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
    .formatToParts(new Date(utcMs)).forEach(p => parts[p.type] = p.value);
  return Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second) - utcMs;
};
const parseIcsDate = (v, tz) => {
  const m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2}))?(Z?)$/);
  if (!m) return null;
  const naive = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  if (!m[4] || m[7] === 'Z' || !tz) return naive;
  let guess = naive;
  for (let i = 0; i < 3; i++) guess = naive - tzOffsetMs(tz, guess); // converge on DST-safe offset
  return guess;
};
const icsUnesc = s => s.replace(/\\n/gi, ' ').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\');
const DAY_MS = 86400000;
const WD = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
// expand one VEVENT's occurrences into [winStart, winEnd] — covers FREQ DAILY/WEEKLY/MONTHLY
// with INTERVAL/COUNT/UNTIL/BYDAY (Google's common subset); no EXDATE.
function expandEvent(ev, winStart, winEnd) {
  const dur = (ev.end != null && ev.start != null) ? ev.end - ev.start : 0;
  const out = [];
  if (!ev.rrule) {
    if (ev.start != null && ev.start <= winEnd && (ev.end == null || ev.end >= winStart)) out.push(ev);
    return out;
  }
  const r = {}; ev.rrule.split(';').forEach(kv => { const p = kv.split('='); r[p[0]] = p[1]; });
  const freq = r.FREQ, interval = +(r.INTERVAL || 1);
  const until = r.UNTIL ? parseIcsDate(r.UNTIL, 'UTC') : Infinity;
  let count = r.COUNT ? +r.COUNT : Infinity, made = 0;
  const byday = r.BYDAY ? r.BYDAY.split(',').map(d => WD[d.slice(-2)]) : null;
  const emit = t => {
    if (t > until || ++made > count) return;
    const o = Object.assign({}, ev, { start: t, end: dur ? t + dur : null });
    if (t <= winEnd && (o.end == null || o.end >= winStart)) out.push(o);
  };
  if (freq === 'WEEKLY' && byday) {
    // step week-by-week from the week containing DTSTART
    let week0 = ev.start - new Date(ev.start).getUTCDay() * DAY_MS;
    for (let w = 0, guard = 0; week0 + w * 7 * interval * DAY_MS <= winEnd + DAY_MS && guard++ < 520; w++) {
      for (const d of byday) {
        const t = week0 + w * 7 * interval * DAY_MS + d * DAY_MS;
        if (t >= ev.start && t <= winEnd + DAY_MS) emit(t);
      }
    }
  } else if (freq === 'MONTHLY') {
    const d0 = new Date(ev.start);
    for (let m = 0, guard = 0; guard++ < 120; m += interval) {
      const cand = new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + m, Math.min(d0.getUTCDate(), 28),
        d0.getUTCHours(), d0.getUTCMinutes(), d0.getUTCSeconds()));
      const t = +cand; if (t > winEnd + DAY_MS || t > until) break;
      if (t >= winStart) emit(t);
    }
  } else { // DAILY (+ fallback for anything else stepping by days)
    const step = (freq === 'DAILY' ? interval : 1) * DAY_MS;
    for (let t = ev.start, guard = 0; t <= winEnd + DAY_MS && guard++ < 2000; t += step) {
      if (byday && !byday.includes(new Date(t).getUTCDay())) continue;
      emit(t);
    }
  }
  return out;
}
function parseICS(text) {
  const lines = text.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/);
  let defTz = null;
  const tzLine = lines.find(l => l.startsWith('X-WR-TIMEZONE:'));
  if (tzLine) defTz = tzLine.slice(14).trim();
  const raw = []; let ev = null;
  for (const l of lines) {
    if (l === 'BEGIN:VEVENT') ev = {};
    else if (l === 'END:VEVENT' && ev) { raw.push(ev); ev = null; }
    else if (ev) {
      const m = l.match(/^([A-Z0-9-]+)(;[^:]*)?:(.*)$/i); if (!m) continue;
      const tz = m[2] && m[2].match(/TZID=([^;:]+)/i);
      if (m[1] === 'DTSTART') { ev.start = parseIcsDate(m[3], tz ? tz[1] : defTz); ev.allday = /^\d{8}$/.test(m[3]); }
      else if (m[1] === 'DTEND') ev.end = parseIcsDate(m[3], tz ? tz[1] : defTz);
      else if (m[1] === 'SUMMARY') ev.summary = icsUnesc(m[3]);
      else if (m[1] === 'LOCATION') ev.location = icsUnesc(m[3]);
      else if (m[1] === 'DESCRIPTION' && !ev.link) { const u = m[3].match(/https?:\/\/[^\s\\"<>]+/); if (u) ev.link = icsUnesc(u[0]); }
      else if (m[1] === 'URL') ev.link = m[3];
      else if (m[1] === 'RRULE') ev.rrule = m[3];
      else if (m[1] === 'STATUS' && m[3] === 'CANCELLED') ev.cancelled = true;
    }
  }
  return { raw, defTz };
}
// --- calendar via MS Graph (learn@kaizenacademy.com.au lives in the tenant —
// client_credentials via AZURE_* from the master .env; better than ICS:
// calendarView pre-expands recurrence and returns onlineMeeting join URLs).
const MASTER_ENV = 'C:\\Users\\eng_a\\OneDrive - KAIZEN ACADEMY PTY LTD\\Automation Workspace\\.env';
let _env = null;
const envGet = k => {
  if (!_env) {
    _env = {};
    try {
      for (const line of fs.readFileSync(MASTER_ENV, 'utf8').split('\n')) {
        const t = line.trim();
        if (t && !t.startsWith('#') && t.includes('=')) {
          const i = t.indexOf('=');
          _env[t.slice(0, i).trim()] = t.slice(i + 1).trim().replace(/^["']|["']$/g, '');
        }
      }
    } catch (e) {}
  }
  return _env[k];
};
const httpsJson = (url, headers) => new Promise((res, rej) =>
  https.get(url, { headers: headers || {}, timeout: 15000 }, r => {
    let b = ''; r.on('data', d => b += d); r.on('end', () => {
      try { res(JSON.parse(b)); } catch (e) { rej(new Error('bad json: ' + b.slice(0, 120))); }
    });
  }).on('error', rej));
const httpsPost = (url, body) => new Promise((res, rej) => {
  const rq = https.request(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }, r => {
    let b = ''; r.on('data', d => b += d); r.on('end', () => {
      try { res(JSON.parse(b)); } catch (e) { rej(new Error('bad json: ' + b.slice(0, 120))); }
    });
  });
  rq.on('error', rej); rq.setTimeout(15000, () => rq.destroy(new Error('timeout')));
  rq.end(body);
});
let graphTok = { at: 0, tok: null };
async function graphToken() {
  if (graphTok.tok && Date.now() - graphTok.at < 50 * 60 * 1000) return graphTok.tok;
  const j = await httpsPost(`https://login.microsoftonline.com/${envGet('AZURE_TENANT_ID')}/oauth2/v2.0/token`,
    new URLSearchParams({
      client_id: envGet('AZURE_CLIENT_ID'), client_secret: envGet('AZURE_CLIENT_SECRET'),
      scope: 'https://graph.microsoft.com/.default', grant_type: 'client_credentials'
    }).toString());
  if (!j.access_token) throw new Error('graph token: ' + JSON.stringify(j).slice(0, 150));
  graphTok = { at: Date.now(), tok: j.access_token };
  return graphTok.tok;
}
const graphTz = dt => Date.parse(dt + (dt.endsWith('Z') ? '' : 'Z')); // Prefer:UTC makes it naive-UTC
async function getEventsGraph(days, upn) {
  const at = await graphToken();
  const s = new Date(), e = new Date(Date.now() + days * DAY_MS);
  const u = 'https://graph.microsoft.com/v1.0/users/' + encodeURIComponent(upn) + '/calendar/calendarView?' +
    'startDateTime=' + s.toISOString() + '&endDateTime=' + e.toISOString() +
    '&$top=60&$orderby=start/dateTime' +
    '&$select=subject,start,end,isAllDay,location,onlineMeeting';
  const j = await httpsJson(u, { Authorization: 'Bearer ' + at, Prefer: 'outlook.timezone="UTC"' });
  if (j.error) throw new Error('graph: ' + (j.error.message || JSON.stringify(j.error)).slice(0, 150));
  return (j.value || []).map(v => ({
    start: graphTz(v.start.dateTime), end: graphTz(v.end.dateTime),
    allday: !!v.isAllDay, summary: v.subject || '(no title)',
    location: (v.location && v.location.displayName) || '',
    link: (v.onlineMeeting && v.onlineMeeting.joinUrl) ||
      ((v.location && v.location.displayName || '').match(/https?:\/\/\S+/) || [])[0] || ''
  }));
}

let icalCache = { at: 0, events: [], error: null };
async function getEvents(days) {
  if (Date.now() - icalCache.at < 5 * 60 * 1000) return icalCache;
  const cal = (dashConfig().calendar || {});
  if (cal.msUser) {
    try {
      const out = await getEventsGraph(days, cal.msUser);
      out.sort((a, b) => a.start - b.start);
      icalCache = { at: Date.now(), events: out.slice(0, 60), error: null };
    } catch (e) { icalCache = Object.assign({ at: Date.now(), events: [] }, { error: String(e.message || e) }); }
    return icalCache;
  }
  if (!cal.icalUrl) return { at: Date.now(), events: [], error: 'no calendar source (msUser or icalUrl) in dashboard-config.json' };
  try {
    const { raw } = parseICS(await fetchText(cal.icalUrl));
    const winStart = Date.now() - DAY_MS, winEnd = Date.now() + days * DAY_MS;
    const out = [];
    for (const ev of raw) if (!ev.cancelled) out.push(...expandEvent(ev, winStart, winEnd));
    out.sort((a, b) => a.start - b.start);
    icalCache = { at: Date.now(), events: out.slice(0, 60), error: null };
  } catch (e) { icalCache = Object.assign({ at: Date.now(), events: [] }, { error: String(e.message || e) }); }
  return icalCache;
}

const serverHandler = (req, res) => {
  const send = (code, obj) => {
    res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(obj));
  };
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  const urlObj = new URL(req.url, 'http://x');
  let p = decodeURIComponent(urlObj.pathname);

  const api = p.match(/^\/api\/cam\/(living-up|living-down)\/(on|off|status)$/);
  if (api) {
    const dev = DEVICES[api[1]];
    if (api[2] === 'status') {
      camStatus(dev).then(s => send(200, Object.assign({ ok: true }, s)))
        .catch(e => send(500, { ok: false, error: String(e.message || e) }));
      return;
    }
    if (busy[api[1]]) return send(409, { ok: false, error: 'flip already in progress' });
    busy[api[1]] = true;
    (api[2] === 'on' ? camOn(dev) : camOff(dev))
      .then(() => camStatus(dev))
      .then(s => send(200, Object.assign({ ok: true }, s)))
      .catch(e => send(500, { ok: false, error: String(e.message || e) }))
      .finally(() => { busy[api[1]] = false; });
    return;
  }

  if (p === '/api/tones') {
    return send(200, { ok: true, tones: Object.entries(TONES).map(([id, t]) => ({ id, label: t.label, notes: t.notes })) });
  }

  // --- dashboard endpoints ---
  if (p === '/api/dash/config') {
    try { return send(200, { ok: true, config: dashConfig() }); }
    catch (e) { return send(500, { ok: false, error: String(e.message || e) }); }
  }
  if (p === '/api/dash/data') {
    const ops = {};
    try {
      for (const f of fs.readdirSync(OPS_DIR))
        if (f.endsWith('.json'))
          try { ops[f.replace(/\.json$/, '')] = JSON.parse(fs.readFileSync(path.join(OPS_DIR, f), 'utf8')); } catch (e) {}
    } catch (e) {}
    return send(200, { ok: true, ops });
  }
  if (p === '/api/dash/events') {
    const days = Math.min(+(urlObj.searchParams.get('days') || 3), 14);
    return getEvents(days)
      .then(r => send(200, { ok: !r.error, events: r.events.map(e => ({
        start: e.start, end: e.end, allday: !!e.allday,
        summary: e.summary || '(no title)', location: e.location || '', link: e.link || ''
      })), error: r.error }))
      .catch(e => send(500, { ok: false, error: String(e.message || e) }));
  }
  if (p === '/api/dash/tasks') {
    const args = {
      due: urlObj.searchParams.get('due') || 'duenow',
      limit: +(urlObj.searchParams.get('limit') || 8)
    };
    const st = urlObj.searchParams.get('status');
    if (st && st.indexOf(',') < 0) args.status = st;
    return mcpCall('hub_tasks', args)
      .then(r => send(200, { ok: true, items: r.items || [], count: r.count }))
      .catch(e => send(500, { ok: false, error: String(e.message || e) }));
  }
  if (p === '/api/dash/task-done') {
    if (req.method !== 'POST') return send(405, { ok: false, error: 'POST only' });
    return readBody(req)
      .then(b => mcpCall('hub_update_task', { id: JSON.parse(b.toString()).id, status: 'done' }))
      .then(() => send(200, { ok: true }))
      .catch(e => send(400, { ok: false, error: String(e.message || e) }));
  }
  if (p === '/api/pc/media') {
    return pcMedia(urlObj.searchParams.get('key'))
      .then(k => send(200, { ok: true, key: k }))
      .catch(e => send(400, { ok: false, error: String(e.message || e) }));
  }
  if (p === '/api/pc/rec') {
    if (req.method === 'GET')
      return send(200, { ok: true, recording: !!rec, elapsed: rec ? Math.round((Date.now() - rec.startedAt) / 1000) : 0 });
    return readBody(req).then(b => {
      const j = JSON.parse(b.toString() || '{}');
      return (j.action === 'stop' ? recStop() : recStart(j.device || ((dashConfig().rec || {}).device)))
        .then(r => send(200, Object.assign({ ok: true }, r)));
    }).catch(e => send(400, { ok: false, error: String(e.message || e) }));
  }
  // Raw audio upload → m4a in Meetings Inbox (iPad/phone mic via getUserMedia —
  // iOS 12 has no MediaRecorder, so the page sends a 16-bit PCM WAV).
  if (p === '/api/pc/rec-upload') {
    if (req.method !== 'POST') return send(405, { ok: false, error: 'POST only' });
    return readBody(req).then(b => {
      if (!b.length) throw new Error('empty body');
      const mime = (req.headers['content-type'] || '').split(';')[0].trim();
      const ext = { 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/wave': 'wav',
        'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3' }[mime] || 'bin';
      const tmp = path.join(REC_TMP, 'up-' + Date.now() + '.' + ext);
      fs.writeFileSync(tmp, b);
      return recFinalise(tmp, 'Recording ' + tsName() + '.m4a')
        .then(g => {
          try { fs.unlinkSync(tmp); } catch (e) {}
          send(200, Object.assign({ ok: true }, g));
        });
    }).catch(e => send(400, { ok: false, error: String(e.message || e) }));
  }
  if (p === '/api/dash/state') {
    const muted = realAudio.muted != null ? realAudio.muted : !!remoteState.muted;
    return send(200, { ok: true, muted: muted, volume: realAudio.volume });
  }
  if (p === '/api/dash/nowplaying') {
    return nowPlaying()
      .then(j => send(200, { ok: true, now: j }))
      .catch(e => send(500, { ok: false, error: String(e.message || e) }));
  }
  if (p === '/api/dash/run') {
    if (req.method !== 'POST') return send(405, { ok: false, error: 'POST only' });
    return readBody(req).then(async b => {
      const btn = dashButton(JSON.parse(b.toString()).id);
      if (!btn) return send(404, { ok: false, error: 'unknown button id' });
      if (btn.media)
        return pcMedia(btn.media).then(() => send(200, { ok: true, ran: 'media:' + btn.media }));
      if (btn.action === 'away')
        return away().then(r => send(200, { ok: true, ran: 'away slept:' + r.slept }));
      if (btn.tuya) {
        const t = btn.tuya;
        const args = t.toggle
          ? ['-X', 'utf8', path.join(ROOT, 'tuya.py'), '--toggle', t.dev, t.toggle || 'auto']
          : ['-X', 'utf8', path.join(ROOT, 'tuya.py'), '--cmd', t.dev, t.code,
             t.value === undefined ? 'true' : JSON.stringify(t.value)];
        const out = await new Promise(res =>
          execFile(PY, args, { timeout: 30000, windowsHide: true },
            (e, so, se) => res((so || se || String(e && e.message || '')).trim())));
        let parsed = null;
        try { parsed = JSON.parse(out); } catch (x) {}
        if (parsed && parsed.ok === false)
          return send(400, { ok: false, error: parsed.error || out.slice(0, 120) });
        // refresh the smartlife tile so the deck shows the new state soon
        spawn(PY, ['-X', 'utf8', path.join(ROOT, 'tuya.py')],
          { windowsHide: true, stdio: 'ignore', detached: true }).unref();
        return send(200, { ok: true, ran: 'tuya ' + (t.dev || '') + ' ' + (t.code || 'toggle') });
      }
      if (btn.cmd) {
        spawn(btn.cmd, { shell: true, detached: true, stdio: 'ignore', windowsHide: true }).unref();
        return send(200, { ok: true, ran: btn.cmd.slice(0, 60) });
      }
      return send(400, { ok: false, error: 'button has no cmd or media' });
    }).catch(e => send(400, { ok: false, error: String(e.message || e) }));
  }

  // /api/dream — start the device's configured screensaver (Google ambient).
  // Called by ForwardService on the Xiaomi boxes when the Mi/TV+ button is
  // pressed; only the shell user may call dreams(), so we proxy it over adb.
  if (p === '/api/dream') {
    const ip = (req.socket.remoteAddress || '').replace(/^.*:/, '');
    if (!/^\d+\.\d+\.\d+\.\d+$/.test(ip))
      return send(400, { ok: false, error: 'could not resolve caller ip' });
    const ep = ip + ':5555';
    console.log(new Date().toISOString(), 'API dream for', ep);
    run(['connect', ep], 6000)
      .then(() => shell(ep, 'service call dreams 1'))
      .then(() => send(200, { ok: true, endpoint: ep }))
      .catch(e => send(500, { ok: false, error: String(e.message || e) }));
    return;
  }

  const devApi = p.match(/^\/api\/dev\/(living-up|living-down|ipad-mini3|all)\/([a-z]+)$/);
  if (devApi) {
    const [, name, action] = devApi;
    console.log(new Date().toISOString(), 'API', name, action, 'from', req.socket.remoteAddress);
    const done = pr => pr.then(r => send(200, { ok: true, results: r }))
      .catch(e => send(500, { ok: false, error: String(e.message || e) }));

    if (action === 'status') return done(fanOut(name, devStatus));
    if (action === 'mute') return done(fanOut(name, devMute));
    if (action === 'unmute') return done(fanOut(name, devUnmute));
    if (action === 'vol') {
      const set = urlObj.searchParams.get('set');
      const dir = urlObj.searchParams.get('dir');
      if ((set == null || set === '') && dir !== 'up' && dir !== 'down')
        return send(400, { ok: false, error: 'vol needs ?set=N (0-15) or ?dir=up|down' });
      return done(fanOut(name, n => devVolume(n, set, dir)));
    }
    if (action === 'buzz') {
      const tone = urlObj.searchParams.get('tone') || 'beep';
      if (!TONES[tone]) return send(400, { ok: false, error: 'unknown tone "' + tone + '" — see /api/tones' });
      return done(fanOut(name, n => evalOn(n, toneExpr(tone))));
    }
    if (action === 'reload') return done(fanOut(name, n => evalOn(n, 'location.reload()')));
    if (action === 'say') {
      const qVoice = urlObj.searchParams.get('voice') || undefined;
      if (req.method === 'GET') {
        const text = urlObj.searchParams.get('text');
        if (!text) return send(400, { ok: false, error: 'text param required' });
        return done(fanOut(name, n => devSay(n, text, qVoice)));
      }
      return readBody(req).then(body => {
        let text = '', voice = qVoice;
        try { const j = JSON.parse(body.toString()); text = j.text; voice = j.voice || voice; }
        catch (e) { text = body.toString(); }
        if (!text) return send(400, { ok: false, error: 'text required' });
        return done(fanOut(name, n => devSay(n, text, voice)));
      }).catch(e => send(400, { ok: false, error: String(e.message || e) }));
    }
    if (action === 'voice') {
      return readBody(req).then(body => {
        if (!body.length) return send(400, { ok: false, error: 'empty body' });
        const mime = (req.headers['content-type'] || '').split(';')[0].trim() || 'audio/webm';
        const ext = EXT_FOR[mime] || 'webm';
        const file = Date.now() + '.' + ext;
        fs.writeFileSync(path.join(VOICE_DIR, file), body);
        const b64 = body.toString('base64');
        return done(fanOut(name, n => evalOn(n, playExpr(b64, mime)).then(r => ({ played: r === 'ok' ? true : r, clip: '/voice/' + file }))));
      }).catch(e => send(400, { ok: false, error: String(e.message || e) }));
    }
    if (action === 'yt') {
      const go = ytUrl => {
        if (!ytUrl) return send(400, { ok: false, error: 'url required' });
        return done(fanOut(name, n => devYt(n, ytUrl)));
      };
      if (req.method === 'GET') return go(urlObj.searchParams.get('url'));
      return readBody(req).then(body => {
        let u = '';
        try { u = JSON.parse(body.toString()).url; } catch (e) { u = body.toString().trim(); }
        return go(u);
      }).catch(e => send(400, { ok: false, error: String(e.message || e) }));
    }
    if (action === 'ytstop')
      return done(fanOut(name, n => evalOn(n, ytStopExpr)));
    return send(404, { ok: false, error: 'unknown action' });
  }

  if (p === '/') p = '/index.html';
  if (p.endsWith('.htm')) p += 'l';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': 'no-cache',
      'Access-Control-Allow-Origin': '*'
    });
    fs.createReadStream(file).pipe(res);
  });
};

// --- xiaomi-down remote button remapper watchdog ---
// /data/local/tmp/keyremap.sh (on the TV) watches the "Xiaomi RC Consumer
// Control" input device and remaps: Mi->ambient, Netflix->YouTube, Prime->Shafak.
// It dies on reboot, so respawn it here whenever it's missing.
const XIOMI_DOWN = '192.168.0.77:5555';
async function ensureKeyremap() {
  try {
    await run(['connect', XIOMI_DOWN], 8000);
    const out = await shell(XIOMI_DOWN, 'ps -A | grep "keyremap.sh" | grep -v grep');
    if (!out.trim())
      await shell(XIOMI_DOWN, 'setsid /system/bin/sh /data/local/tmp/keyremap.sh </dev/null >/dev/null 2>&1 &');
  } catch (e) { /* TV offline — retry next tick */ }
}
ensureKeyremap();
setInterval(ensureKeyremap, 120000);

// --- iPad Web-Inspector bridge watchdog ---
// The `webinspector cdp` process dies whenever the iPad's mobdev2 session
// drops, and the DeveloperDiskImage unmounts on every iOS reboot/update
// (needed for screenshots + dvt launch/kill — not for the CDP bridge itself).
// Respawn / re-mount as required; the iPad lives on a wall charger.
const iosFails = {};
async function ensureIosBridge() {
  for (const name of Object.keys(IOS_DEVICES)) {
    let healthy = false;
    try {
      const targets = await Promise.race([iosTargets(name),
        sleep(4000).then(() => { throw new Error('timeout'); })]);
      // zombie check: shim still listens but the mobdev2 session inside is dead
      healthy = Array.isArray(targets) && targets.some(t => t.type === 'page');
    } catch (e) {}
    if (healthy) { iosFails[name] = 0; continue; }
    iosFails[name] = (iosFails[name] || 0) + 1;
    // first failure: nudge the Wi-Fi lockdown channel — often revives the session
    // without a respawn (USB path in spawnIosBridge handles the rest)
    if (iosFails[name] === 1)
      await pmd3(['lockdown', 'get', 'com.apple.mobile.wireless_lockdown', '--mobdev2'], 8000).catch(() => {});
    console.log(new Date().toISOString(), 'ios cdp bridge dead for', name,
      '(fail #' + iosFails[name] + ') — respawning');
    await spawnIosBridge(name);
  }
  try {
    const mounted = await pmd3(['mounter', 'lookup', 'Developer', '--mobdev2'], 15000).catch(() => '');
    if (!/signature/i.test(mounted))
      await pmd3(['mounter', 'mount-developer',
        path.join(DDI_DIR, 'DeveloperDiskImage.dmg'),
        path.join(DDI_DIR, 'DeveloperDiskImage.dmg.signature'),
        '--mobdev2'], 60000);
  } catch (e) { /* iPad unreachable — retry next tick */ }
}
ensureIosBridge();

// real Windows mute/volume state (pycaw reads what SendKeys can only write)
const realAudio = { muted: null, volume: null };
const pollAudioState = () => {
  const cp = spawn(PY, [path.join(ROOT, 'audio-state.py')], { windowsHide: true });
  let out = '';
  cp.stdout.on('data', d => out += d);
  cp.on('close', () => {
    try {
      const j = JSON.parse(out.trim());
      realAudio.muted = j.muted; realAudio.volume = j.volume;
      remoteState.muted = j.muted; // keep stored state in sync with truth
    } catch (e) {}
  });
};
pollAudioState();
setInterval(pollAudioState, 5000);

// ops producers (kit/teachable/linkedin → ops/*.json) — refresh every 15 min
const OPS_REFRESH_MS = 15 * 60 * 1000;
const opsRefresh = () =>
  spawn(PY, [path.join(ROOT, 'dash-ops-refresh.py')], { windowsHide: true, stdio: 'ignore' }).unref();
opsRefresh();
setInterval(opsRefresh, OPS_REFRESH_MS);
setInterval(ensureIosBridge, 30000); // 30s ticks — dead bridge window was up to 2min

// keyboard media-key hook (K710 etc.) — swallows VK_MEDIA_* and routes via SMTC
{
  const mk = path.join(ROOT, 'mediakeys.exe');
  if (fs.existsSync(mk)) spawn(mk, [], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
}

http.createServer(serverHandler).listen(PORT, '0.0.0.0', () =>
  console.log(`serving ${ROOT} on http://0.0.0.0:${PORT}`));

// Optional HTTPS twin on :8788 — phone browsers need a secure origin for mic
// recording. Generate certs/remote.{key,crt} with openssl for IP 192.168.0.4.
try {
  const key = fs.readFileSync(path.join(CERT_DIR, 'remote.key'));
  const cert = fs.readFileSync(path.join(CERT_DIR, 'remote.crt'));
  https.createServer({ key, cert }, serverHandler).listen(TLS_PORT, '0.0.0.0', () =>
    console.log(`https twin on https://0.0.0.0:${TLS_PORT}`));
  // iPad dashboard port: the iPad's stale remote.html service worker is
  // registered on :8788 and hijacks every navigation there — a fresh origin
  // sidesteps it entirely (SW is per scheme+host+port).
  https.createServer({ key, cert }, serverHandler).listen(TLS_PORT + 1, '0.0.0.0', () =>
    console.log(`https ipad origin on https://0.0.0.0:${TLS_PORT + 1}`));
} catch (e) {
  console.log('no certs/remote.{key,crt} — https twin disabled (mic recording unavailable)');
}
