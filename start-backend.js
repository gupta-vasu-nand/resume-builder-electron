// start-backend.js - Direct launcher for the backend server
const { spawn } = require('child_process');
const path = require('path');

// Get the absolute path to server.js
const serverPath = path.join(__dirname, 'backend', 'server.js');

// Spawn the node process directly with the script path as an argument
// This avoids shell path splitting issues
const proc = spawn(process.execPath, [serverPath], {
    stdio: ['pipe', 'pipe', 'pipe', 'ipc'],
    env: {
        ...process.env,
        NODE_ENV: process.env.NODE_ENV || 'production'
    },
    windowsHide: true,
    // Don't use shell, pass arguments directly
    shell: false
});

// Forward all output to parent process
proc.stdout.on('data', (data) => {
    process.stdout.write(data);
});

proc.stderr.on('data', (data) => {
    process.stderr.write(data);
});

proc.on('message', (msg) => {
    if (process.send) {
        process.send(msg);
    }
});

proc.on('exit', (code) => {
    process.exit(code);
});

// Handle IPC messages from parent
process.on('message', (msg) => {
    if (msg === 'shutdown') {
        proc.send('shutdown');
    }
});

// Handle signals
process.on('SIGTERM', () => {
    proc.kill('SIGTERM');
});

process.on('SIGINT', () => {
    proc.kill('SIGINT');
});