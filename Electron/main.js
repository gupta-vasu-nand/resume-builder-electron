const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const { spawn, exec } = require('child_process');
const fs = require('fs-extra');
const os = require('os');
const http = require('http');

let mainWindow = null;
let backendProcess = null;
let isDev = process.env.NODE_ENV === 'development';

// Ensure required directories exist
const ensureDirectories = async () => {
  const dirs = [
    path.join(__dirname, '../uploads'),
    path.join(__dirname, '../uploads/profiles'),
    path.join(__dirname, '../uploads/projects'),
    path.join(__dirname, '../uploads/certifications'),
    path.join(__dirname, '../uploads/publications'),
    path.join(__dirname, '../uploads/portfolio'),
    path.join(__dirname, '../exports'),
    path.join(__dirname, '../exports/pdf'),
    path.join(__dirname, '../exports/docx'),
    path.join(__dirname, '../logs'),
    path.join(__dirname, '../frontend/templates/resume'),
    path.join(__dirname, '../frontend/templates/cv'),
    path.join(__dirname, '../frontend/templates/portfolio'),
    path.join(__dirname, '../frontend/template-images')
  ];

  for (const dir of dirs) {
    await fs.ensureDir(dir);
  }
};

// Check if server is running by making a request
const isServerReady = async (port) => {
  return new Promise((resolve) => {
    const options = {
      hostname: '127.0.0.1',
      port: port,
      path: '/api/health',
      timeout: 2000,
      method: 'GET'
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve(json.status === 'healthy');
        } catch (e) {
          resolve(false);
        }
      });
    });

    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });

    req.end();
  });
};

// Wait for server to be ready
const waitForServer = async (port, maxAttempts = 30) => {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      if (await isServerReady(port)) {
        console.log(`Server is ready on port ${port}`);
        return true;
      }
    } catch (error) {
      // Ignore errors
    }
    
    console.log(`Waiting for server... attempt ${i + 1}/${maxAttempts}`);
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  return false;
};

// Start backend server
const startBackend = async () => {
  const port = 3000;
  
  // Check if server is already running
  if (await isServerReady(port)) {
    console.log('Backend server already running');
    return true;
  }

  console.log('Starting backend server...');
  
  // On Windows, use the wrapper script to avoid path space issues
  if (process.platform === 'win32') {
    // Use the wrapper script that handles paths correctly
    const wrapperPath = path.join(__dirname, '../start-backend.js');
    
    // Spawn node with the wrapper - this avoids shell path splitting
    backendProcess = spawn(process.execPath, [wrapperPath], {
      env: {
        ...process.env,
        NODE_ENV: isDev ? 'development' : 'production'
      },
      stdio: ['pipe', 'pipe', 'pipe', 'ipc'],
      windowsHide: true,
      // Important: Do NOT use shell: true
      shell: false
    });
  } else {
    // On non-Windows, we can spawn directly
    const backendPath = path.join(__dirname, '../backend/server.js');
    backendProcess = spawn(process.execPath, [backendPath], {
      env: {
        ...process.env,
        NODE_ENV: isDev ? 'development' : 'production'
      },
      stdio: ['pipe', 'pipe', 'pipe', 'ipc'],
      shell: false
    });
  }

  // Handle process output
  backendProcess.stdout.on('data', (data) => {
    const output = data.toString().trim();
    if (output) {
      console.log(`[Backend]: ${output}`);
    }
  });

  backendProcess.stderr.on('data', (data) => {
    const output = data.toString().trim();
    if (output) {
      console.error(`[Backend Error]: ${output}`);
    }
  });

  backendProcess.on('error', (err) => {
    console.error('Failed to start backend:', err);
  });

  backendProcess.on('exit', (code, signal) => {
    if (code !== 0 && code !== null) {
      console.error(`Backend process exited with code ${code}${signal ? ` (${signal})` : ''}`);
    }
  });

  // Handle IPC messages from backend
  backendProcess.on('message', (msg) => {
    if (msg === 'ready') {
      console.log('Backend reported ready via IPC');
    }
  });

  // Wait for server to be ready
  const serverReady = await waitForServer(port);
  if (serverReady) {
    console.log('Backend server is ready');
    return true;
  } else {
    console.error('Backend server failed to start within timeout');
    if (backendProcess.exitCode !== null) {
      console.error(`Process exited with code ${backendProcess.exitCode}`);
    }
    return false;
  }
};

// Create main window
const createWindow = async () => {
  try {
    await ensureDirectories();
    
    const ready = await startBackend();
    if (!ready) {
      console.error('Failed to start backend server');
      dialog.showErrorBox('Startup Error', 
        'Failed to start the backend server. Please check:\n' +
        '1. MongoDB is running (run "mongod" in terminal)\n' +
        '2. Port 3000 is available\n' +
        '3. Check the logs for more details');
      app.quit();
      return;
    }

    mainWindow = new BrowserWindow({
      width: 1400,
      height: 900,
      minWidth: 1024,
      minHeight: 768,
      icon: path.join(__dirname, '../build/icon.png'),
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        preload: path.join(__dirname, 'preload.js')
      },
      show: false
    });

    // Load the app
    mainWindow.loadURL('http://localhost:3000');
    
    mainWindow.once('ready-to-show', () => {
      mainWindow.show();
      if (isDev) {
        mainWindow.webContents.openDevTools();
      }
    });

    mainWindow.on('closed', () => {
      mainWindow = null;
    });

    // Handle external links
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('https:') || url.startsWith('http:')) {
        require('electron').shell.openExternal(url);
      }
      return { action: 'deny' };
    });

  } catch (error) {
    console.error('Failed to create window:', error);
    dialog.showErrorBox('Startup Error', error.message);
    app.quit();
  }
};

// App event handlers
app.whenReady().then(() => {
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

// Cleanup before quit
app.on('before-quit', async (event) => {
  event.preventDefault();
  
  console.log('Shutting down...');
  
  if (backendProcess && !backendProcess.killed) {
    console.log('Stopping backend server...');
    
    // Try graceful shutdown
    if (backendProcess.connected) {
      backendProcess.send('shutdown');
    }
    
    // Force kill after timeout
    setTimeout(() => {
      if (backendProcess && !backendProcess.killed) {
        if (process.platform === 'win32') {
          exec(`taskkill /pid ${backendProcess.pid} /f /t`, (error) => {
            if (error) {
              console.error('Failed to kill backend process:', error);
            }
          });
        } else {
          backendProcess.kill('SIGTERM');
        }
      }
    }, 3000);
    
    // Wait for process to exit
    await new Promise((resolve) => {
      backendProcess.on('exit', () => {
        console.log('Backend process exited');
        resolve();
      });
      setTimeout(resolve, 5000);
    });
  }
  
  app.exit();
});

// IPC handlers
ipcMain.handle('get-app-path', () => {
  return app.getPath('userData');
});

ipcMain.handle('show-open-dialog', async (event, options) => {
  return await dialog.showOpenDialog(mainWindow, options);
});

ipcMain.handle('show-save-dialog', async (event, options) => {
  return await dialog.showSaveDialog(mainWindow, options);
});

ipcMain.handle('get-system-info', () => {
  return {
    platform: process.platform,
    arch: process.arch,
    version: process.version,
    cpus: os.cpus().length,
    memory: os.totalmem(),
    freeMemory: os.freemem()
  };
});