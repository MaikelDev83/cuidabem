const { app, BrowserWindow, shell, Tray, Menu, nativeImage } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

let janela = null;
let tray = null;
let saindo = false;

function criarJanela() {
    janela = new BrowserWindow({
        width: 1280,
        height: 820,
        minWidth: 360,
        minHeight: 600,
        title: 'CuidaBem',
        backgroundColor: '#F4F7F8',
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            zoomFactor: 1,
            // Evita que o Windows reduza o intervalo dos alarmes com a janela oculta.
            backgroundThrottling: false
        }
    });

    const entry = path.join(__dirname, 'app', 'index.html');
    janela.loadURL(pathToFileURL(entry).href);

    // O X minimiza para a bandeja: o processo continua vivo e os alarmes seguem ativos.
    janela.on('close', (event) => {
        if (saindo) return;
        event.preventDefault();
        janela.hide();
    });

    // Mesma proteção do APK: pinça/duplo toque não pode alterar a escala da página.
    janela.webContents.on('zoom-changed', (event) => {
        event.preventDefault();
        janela.webContents.setZoomFactor(1);
    });

    // Links externos abrem no navegador padrão, nunca dentro do app.
    janela.webContents.setWindowOpenHandler(({ url }) => {
        if (/^https?:$/.test(new URL(url).protocol)) {
            shell.openExternal(url);
        }
        return { action: 'deny' };
    });
}

function mostrarJanela() {
    if (janela && !janela.isDestroyed()) {
        janela.show();
        janela.focus();
        return;
    }
    criarJanela();
}

function criarTray() {
    if (tray) return;

    const icone = nativeImage.createFromPath(path.join(__dirname, 'app', 'icon.ico'));
    tray = new Tray(icone.isEmpty() ? nativeImage.createEmpty() : icone);
    tray.setToolTip('CuidaBem — alarmes ativos');
    tray.setContextMenu(Menu.buildFromTemplate([
        { label: 'Abrir CuidaBem', click: mostrarJanela },
        { type: 'separator' },
        {
            label: 'Sair (encerrar alarmes)',
            click: () => {
                saindo = true;
                app.quit();
            }
        }
    ]));
    tray.on('double-click', mostrarJanela);
}

app.whenReady().then(() => {
    criarJanela();
    criarTray();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) criarJanela();
        else mostrarJanela();
    });
});

app.on('before-quit', () => {
    saindo = true;
});

app.on('window-all-closed', () => {
    if (saindo) app.quit();
});
