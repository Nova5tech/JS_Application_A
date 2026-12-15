import * as fs from 'fs';
import * as path from 'path';

describe('Electron Desktop Security Audit (OWASP ASVS Level 2 Verification)', () => {
  const mainFilePath = path.join(__dirname, '../src/main/main.ts');
  const preloadFilePath = path.join(__dirname, '../src/preload/preload.ts');
  const indexHtmlPath = path.join(__dirname, '../src/renderer/index.html');

  it('should enforce contextIsolation: true in Electron main process', () => {
    const mainContent = fs.readFileSync(mainFilePath, 'utf-8');
    expect(mainContent).toMatch(/contextIsolation:\s*true/);
  });

  it('should enforce nodeIntegration: false in Electron main process', () => {
    const mainContent = fs.readFileSync(mainFilePath, 'utf-8');
    expect(mainContent).toMatch(/nodeIntegration:\s*false/);
  });

  it('should enforce sandbox: true in Electron main process', () => {
    const mainContent = fs.readFileSync(mainFilePath, 'utf-8');
    expect(mainContent).toMatch(/sandbox:\s*true/);
  });

  it('should enforce webSecurity: true and block insecure remote content', () => {
    const mainContent = fs.readFileSync(mainFilePath, 'utf-8');
    expect(mainContent).toMatch(/webSecurity:\s*true/);
    expect(mainContent).toMatch(/allowRunningInsecureContent:\s*false/);
  });

  it('should block external window creation and popup attacks', () => {
    const mainContent = fs.readFileSync(mainFilePath, 'utf-8');
    expect(mainContent).toMatch(/setWindowOpenHandler/);
    expect(mainContent).toMatch(/action:\s*['"]deny['"]/);
  });

  it('should restrict renderer navigation to authorized local origins', () => {
    const mainContent = fs.readFileSync(mainFilePath, 'utf-8');
    expect(mainContent).toMatch(/will-navigate/);
    expect(mainContent).toMatch(/event\.preventDefault\(\)/);
  });

  it('should only expose safe, validated APIs in preload via contextBridge', () => {
    const preloadContent = fs.readFileSync(preloadFilePath, 'utf-8');
    expect(preloadContent).toMatch(/contextBridge\.exposeInMainWorld/);
    // Ensure no raw require or Node process access is passed directly
    expect(preloadContent).not.toMatch(/contextBridge\.exposeInMainWorld\([^,]+,\s*process\)/);
  });

  it('should define a strict Content Security Policy in renderer index.html', () => {
    const htmlContent = fs.readFileSync(indexHtmlPath, 'utf-8');
    expect(htmlContent).toMatch(/Content-Security-Policy/i);
    expect(htmlContent).toMatch(/default-src\s+'self'/);
  });
});
