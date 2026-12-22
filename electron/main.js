'use strict'

const { app, protocol, net, BrowserWindow, ipcMain } = require('electron')
const path = require('path')
const { pathToFileURL } = require('url')
const Storage = require('./storage')

const DIST = path.join(__dirname, '..', 'dist')

// Keep a global reference of the window object, if you don't, the window will
// be closed automatically when the JavaScript object is garbage collected.
let win

const isDevelopment = !app.isPackaged && !!process.env.VITE_DEV_SERVER_URL

// Storage
const storage = new Storage({
  // We'll call our data file 'user-preferences'
  configName: 'user-preferences',
  defaults: {
    // 1200x600 is the default size of our window
    windowBounds: { width: 1200, height: 600 }
  }
});

// Scheme must be registered before the app is ready
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { secure: true, standard: true, supportFetchAPI: true } }
])

// Serve the built app, falling back to index.html for client side routes.
function serveApp() {
  protocol.handle('app', (request) => {
    const { pathname } = new URL(request.url)
    const file = path.normalize(path.join(DIST, decodeURIComponent(pathname)))
    const isAsset = file.startsWith(DIST + path.sep) && path.extname(file) !== ''
    return net.fetch(pathToFileURL(isAsset ? file : path.join(DIST, 'index.html')).toString())
  })
}

function createWindow() {
  // Window size
  let { width, height } = storage.get('windowBounds');
  // Create the browser window.
  win = new BrowserWindow({
    width: width,
    height: height,
    backgroundColor: '#fff', // prevents blurry text: https://electronjs.org/docs/faq#the-font-looks-blurry-what-is-this-and-what-can-i-do
    useContentSize: true,
    frame: false,
    webPreferences: {
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
    },
    icon: path.join(isDevelopment ? path.join(__dirname, '..', 'public') : DIST, 'icon.png')
  })

  if (isDevelopment) {
    // Load the url of the dev server if in development mode
    win.loadURL(process.env.VITE_DEV_SERVER_URL)
    if (!process.env.IS_TEST) win.webContents.openDevTools({ mode: 'detach' })
  } else {
    // Load the built app when not in development
    win.loadURL('app://studenclick/')
  }

  win.setMinimumSize(400, 50)

  win.on('closed', () => {
    win = null
  })

  win.on('resize', () => {
    // The event doesn't pass us the window size, so we call the `getBounds` method which returns an object with
    // the height, width, and x and y coordinates.
    let { width, height } = win.getBounds();
    // Now that we have them, save them using the `set` method.
    storage.set('windowBounds', { width, height });
  });
}

// Quit when all windows are closed.
app.on('window-all-closed', () => {
  // On macOS it is common for applications and their menu bar
  // to stay active until the user quits explicitly with Cmd + Q
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  // On macOS it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (win === null) {
    createWindow()
  }
})

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.on('ready', () => {
  serveApp()
  createWindow()
})

// Exit cleanly on request from parent process in development mode.
if (isDevelopment) {
  if (process.platform === 'win32') {
    process.on('message', (data) => {
      if (data === 'graceful-exit') {
        app.quit()
      }
    })
  } else {
    process.on('SIGTERM', () => {
      app.quit()
    })
  }
}

ipcMain.on('set-title', (event, args) => {
  win.setTitle(args)
})

ipcMain.on('close-app', () => {
  win.close()
  // require('electron').remote.getCurrentWindow().id
  // console.log("test")
})

ipcMain.on('maximize-app', () => {
  win.isMaximized() ? win.unmaximize() : win.maximize();
})

ipcMain.on('minimize-app', () => {
  win.minimize()
})