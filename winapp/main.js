const { app, BrowserWindow, powerSaveBlocker, session } = require('electron');

// Old/stripped Windows (Tiny10 etc.): GPU and sandbox crash silently
app.disableHardwareAcceleration();
app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-gpu-sandbox');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    backgroundColor: '#0a0a0a',
    autoHideMenuBar: true,
    fullscreen: true,
    webPreferences: { contextIsolation: true }
  });

  // F11 toggles fullscreen, Esc exits fullscreen, Ctrl+Q quits
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') win.setFullScreen(!win.isFullScreen());
    else if (input.key === 'Escape' && win.isFullScreen()) win.setFullScreen(false);
    else if (input.key.toLowerCase() === 'q' && input.control) app.quit();
  });

  win.loadFile('index.html');
}

app.whenReady().then(() => {
  // Screensaver mode: keep display + system awake while the app runs
  powerSaveBlocker.start('prevent-display-sleep');
  powerSaveBlocker.start('prevent-app-suspension');

  // Allow the page's permission requests (geolocation, media for azan audio)
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => {
    cb(['geolocation', 'media', 'notifications'].includes(permission));
  });

  createWindow();
});
app.on('window-all-closed', () => app.quit());
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
