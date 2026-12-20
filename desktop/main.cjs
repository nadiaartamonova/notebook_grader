const { app, BrowserWindow, ipcMain, dialog, clipboard, safeStorage } = require('electron');
const { join, basename } = require('node:path');
const { writeFileSync } = require('node:fs');
const { pathToFileURL } = require('node:url');
let store;
const singleInstance = app.requestSingleInstanceLock();
if (!singleInstance) app.quit();
else {
  app.on('second-instance', () => {
    const window = BrowserWindow.getAllWindows()[0];
    if (window) {
      if (window.isMinimized()) window.restore();
      window.focus();
    }
  });
  app
    .whenReady()
    .then(async () => {
      const { Store, UserError } = await import('../backend/store.js');
      const { createKeyStore } = await import('../backend/ai/key-store.js');
      const dataDirectory = app.isPackaged
        ? join(app.getPath('userData'), 'data')
        : join(__dirname, '..', '.local-data');
      store = new Store(dataDirectory, {
        passwordMode: app.isPackaged ? 'strict' : 'test',
        aiDevelopment: !app.isPackaged,
        aiRuntime: { keyStore: createKeyStore(dataDirectory, safeStorage) },
      });
      const page = pathToFileURL(join(__dirname, '..', 'build', 'index.html')).href;
      ipcMain.handle('practicum:command', async (event, command, payload) => {
        if (
          !event.senderFrame ||
          event.senderFrame !== event.sender.mainFrame ||
          event.senderFrame.url !== page
        )
          throw new Error('Lubamatu päringu allikas.');
        try {
          let data = await store.dispatch(command, payload);
          if (command === 'copyReviewText') {
            clipboard.writeText(data.text);
            data = { copied: true };
          }
          // CSV эксперимента сохраняется туда, куда укажет преподаватель; BOM — для Excel.
          if (command === 'exportExperimentCsv') {
            const target = await dialog.showSaveDialog(
              BrowserWindow.fromWebContents(event.sender),
              {
                title: 'Salvesta eksperimendi andmed',
                defaultPath: data.fileName,
                filters: [{ name: 'CSV', extensions: ['csv'] }],
              },
            );
            if (target.canceled || !target.filePath) data = { saved: false };
            else {
              writeFileSync(target.filePath, '\ufeff' + data.text, 'utf8');
              data = { saved: true, fileName: basename(target.filePath) };
            }
          }
          return { ok: true, data };
        } catch (error) {
          return {
            ok: false,
            error:
              error instanceof UserError
                ? error.message
                : 'Andmeid ei õnnestunud salvestada. Proovige uuesti. Kui viga kordub, kontrollige vaba kettaruumi.',
          };
        }
      });
      const window = new BrowserWindow({
        width: 1280,
        height: 880,
        minWidth: 800,
        minHeight: 600,
        title: 'Praktikum',
        show: false,
        webPreferences: {
          preload: join(__dirname, 'preload.cjs'),
          contextIsolation: true,
          nodeIntegration: false,
          sandbox: true,
        },
      });
      window.setMenuBarVisibility(false);
      window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
      window.webContents.on('will-navigate', (event) => event.preventDefault());
      window.webContents.session.setPermissionRequestHandler((_contents, _permission, callback) =>
        callback(false),
      );
      window.once('ready-to-show', () => window.show());
      await window.loadURL(page);
    })
    .catch((error) => {
      dialog.showErrorBox(
        'Praktikumi ei õnnestunud avada',
        'Kohalikku andmebaasi või kasutajaliidest ei õnnestunud avada. Andmeid ei kustutatud.\n' +
          error.message,
      );
      app.quit();
    });
  app.on('window-all-closed', () => app.quit());
  app.on('will-quit', () => store?.close());
}
