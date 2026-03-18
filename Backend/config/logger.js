const winston = require('winston');
const DailyRotateFile = require('winston-daily-rotate-file');
const path = require('path');
const fs = require('fs-extra');

// Ensure logs directory exists
const logsDir = path.join(__dirname, '../../logs');
fs.ensureDirSync(logsDir);

// Define log format
const { combine, timestamp, printf, colorize, json } = winston.format;

const customFormat = printf(({ level, message, timestamp, ...metadata }) => {
    let msg = `${timestamp} [${level}]: ${message}`;
    if (Object.keys(metadata).length > 0 && metadata[0] !== undefined) {
        msg += ` ${JSON.stringify(metadata)}`;
    }
    return msg;
});

const jsonFormat = combine(
    timestamp(),
    json()
);

// Configure transports
const transports = [
    // Console transport for development
    new winston.transports.Console({
        format: combine(
            colorize(),
            timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
            customFormat
        ),
        level: process.env.LOG_LEVEL || 'info'
    }),

    // Daily rotate file for all logs
    new DailyRotateFile({
        filename: path.join(logsDir, 'app-%DATE%.log'),
        datePattern: 'YYYY-MM-DD',
        maxSize: process.env.LOG_MAX_SIZE || '20m',
        maxFiles: process.env.LOG_MAX_FILES || '30d',
        format: jsonFormat,
        level: 'info'
    }),

    // Daily rotate file for errors
    new DailyRotateFile({
        filename: path.join(logsDir, 'error-%DATE%.log'),
        datePattern: 'YYYY-MM-DD',
        maxSize: process.env.LOG_MAX_SIZE || '20m',
        maxFiles: process.env.LOG_MAX_FILES || '30d',
        format: jsonFormat,
        level: 'error'
    })
];

// Create logger
const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    transports,
    exitOnError: false
});

// Add request logging method
logger.logRequest = (req, status, duration, metadata = {}) => {
    logger.info('API Request', {
        method: req.method,
        url: req.url,
        status,
        duration,
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('user-agent'),
        ...metadata
    });
};

// Add error logging method
logger.logError = (error, req = null) => {
    const logData = {
        message: error.message,
        stack: error.stack,
        code: error.code
    };

    if (req) {
        logData.path = req.url;
        logData.method = req.method;
        logData.body = req.body;
        logData.params = req.params;
        logData.query = req.query;
    }

    logger.error('Error occurred', logData);
};

module.exports = logger;