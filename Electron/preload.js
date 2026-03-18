const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld(
    'electronAPI', {
    // App info
    getAppPath: () => ipcRenderer.invoke('get-app-path'),
    getSystemInfo: () => ipcRenderer.invoke('get-system-info'),

    // File dialogs
    showOpenDialog: (options) => ipcRenderer.invoke('show-open-dialog', options),
    showSaveDialog: (options) => ipcRenderer.invoke('show-save-dialog', options),

    // Notifications
    showNotification: (title, body) => {
        new Notification(title, { body });
    },

    // Listeners
    on: (channel, callback) => {
        const validChannels = ['backend-status', 'export-progress'];
        if (validChannels.includes(channel)) {
            ipcRenderer.on(channel, (event, ...args) => callback(...args));
        }
    },

    removeAllListeners: (channel) => {
        ipcRenderer.removeAllListeners(channel);
    }
}
);

// Expose environment info
contextBridge.exposeInMainWorld(
    'env', {
    isDev: process.env.NODE_ENV === 'development',
    platform: process.platform
}
);