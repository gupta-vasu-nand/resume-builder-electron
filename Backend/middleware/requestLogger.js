const logger = require('../config/logger');

const requestLogger = (req, res, next) => {
    const start = Date.now();

    // Store original end
    const originalEnd = res.end;

    // Override end to log after response
    res.end = function (chunk, encoding) {
        res.end = originalEnd;
        res.end(chunk, encoding);

        const duration = Date.now() - start;

        // Log request
        logger.logRequest(req, res.statusCode, duration, {
            contentLength: res.get('Content-Length'),
            contentType: res.get('Content-Type')
        });
    };

    next();
};

module.exports = requestLogger;