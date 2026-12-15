import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import * as fs from 'fs';

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 800,
    minWidth: 1200,
    minHeight: 700,
    show: true,
    title: 'QuarryBooks — Official Accounting & Inventory (Application A)',
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true, // OWASP ASVS Level 2
      nodeIntegration: false, // OWASP ASVS Level 2
      sandbox: true,          // OWASP ASVS Level 2
      webSecurity: true,
      allowRunningInsecureContent: false
    }
  });

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
    try {
      fs.appendFileSync(
        'C:\\Users\\venuc\\.gemini\\antigravity\\brain\\aa998f0b-b5f9-42a7-82fe-5ce2aaa7e90f\\main_lifecycle.log',
        `did-fail-load: ${errorCode} ${errorDescription}\n`
      );
    } catch {}
  });

  // Security: Block any external window creation attempts
  mainWindow.webContents.setWindowOpenHandler(() => {
    return { action: 'deny' };
  });

  // Security: Prevent arbitrary URL navigation
  mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
    const parsedUrl = new URL(navigationUrl);
    const isAllowed =
      parsedUrl.protocol === 'file:' ||
      (parsedUrl.hostname === 'localhost' && parsedUrl.port === '5173');
    if (!isAllowed) {
      event.preventDefault();
    }
  });

  mainWindow.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    try {
      fs.appendFileSync(
        'C:\\Users\\venuc\\.gemini\\antigravity\\brain\\aa998f0b-b5f9-42a7-82fe-5ce2aaa7e90f\\renderer_console.log',
        `[Level ${level}] ${message} at ${sourceId}:${line}\n`
      );
    } catch {}
  });

  const shouldCapture = process.env.QB_CAPTURE_SCREENSHOT || process.argv.some((arg) => arg.includes('capture-screenshot'));

  const isDev = !app.isPackaged && !shouldCapture;
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  // Automated E2E Visual Verification Support
  if (shouldCapture) {
    mainWindow.webContents.once('did-finish-load', () => {
      try {
        fs.appendFileSync(
          'C:\\Users\\venuc\\.gemini\\antigravity\\brain\\aa998f0b-b5f9-42a7-82fe-5ce2aaa7e90f\\main_lifecycle.log',
          `did-finish-load fired. Waiting 4000ms for React mount...\n`
        );
      } catch {}

      setTimeout(async () => {
        try {
          if (!mainWindow) return;
          try {
            const rects = await mainWindow.webContents.executeJavaScript(`
              (() => {
                const aside = document.querySelector('aside');
                const nav = document.querySelector('nav');
                const img = document.querySelector('aside img');
                const visual = img ? img.parentElement : null;
                const footer = aside ? aside.children[aside.children.length - 1] : null;
                return {
                  aside: aside ? { top: aside.offsetTop, height: aside.offsetHeight } : null,
                  nav: nav ? { top: nav.offsetTop, height: nav.offsetHeight } : null,
                  visual: visual ? { top: visual.offsetTop, height: visual.offsetHeight, classes: visual.className } : null,
                  footer: footer ? { top: footer.offsetTop, height: footer.offsetHeight } : null
                };
              })()
            `);
            fs.appendFileSync(
              'C:\\Users\\venuc\\.gemini\\antigravity\\brain\\aa998f0b-b5f9-42a7-82fe-5ce2aaa7e90f\\main_lifecycle.log',
              `DOM Rects: ${JSON.stringify(rects, null, 2)}\n`
            );
          } catch (err) {
            fs.appendFileSync(
              'C:\\Users\\venuc\\.gemini\\antigravity\\brain\\aa998f0b-b5f9-42a7-82fe-5ce2aaa7e90f\\main_lifecycle.log',
              `DOM check err: ${String(err)}\n`
            );
          }

          const image = await mainWindow.webContents.capturePage();
          const outPath =
            process.env.QB_SCREENSHOT_OUT ||
            'C:\\Users\\venuc\\.gemini\\antigravity\\brain\\aa998f0b-b5f9-42a7-82fe-5ce2aaa7e90f\\sidebar_quarry_photograph_verified.png';
          fs.writeFileSync(outPath, image.toPNG());
          try {
            fs.appendFileSync(
              'C:\\Users\\venuc\\.gemini\\antigravity\\brain\\aa998f0b-b5f9-42a7-82fe-5ce2aaa7e90f\\main_lifecycle.log',
              `Screenshot written to ${outPath}, size: ${fs.statSync(outPath).size}\n`
            );
          } catch {}
        } catch (e) {
          fs.writeFileSync(
            'C:\\Users\\venuc\\.gemini\\antigravity\\brain\\aa998f0b-b5f9-42a7-82fe-5ce2aaa7e90f\\screenshot_err.log',
            String(e)
          );
        } finally {
          app.quit();
        }
      }, 5000);
    });
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Security: Typed, validated IPC handlers
ipcMain.handle('app:get-version', () => {
  return app.getVersion();
});

ipcMain.handle('app:get-api-url', () => {
  return process.env.VITE_API_URL || 'https://jq-a1.onrender.com/api';
});

app.whenReady().then(() => {
  try {
    fs.writeFileSync(
      'C:\\Users\\venuc\\.gemini\\antigravity\\brain\\aa998f0b-b5f9-42a7-82fe-5ce2aaa7e90f\\main_lifecycle.log',
      `app.whenReady fired. Argv: ${process.argv.join(' ')}\n`
    );
  } catch {}
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
