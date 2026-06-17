const { AppError } = require('../errors/errors');

function createErrorHandler(logger) {
    return function errorHandler(err, req, res, next) {
        if (err.type === 'entity.parse.failed') {
            return res.status(400).json({
                error: {
                    type: 'ValidationError',
                    message: 'Request body must be valid JSON'
                }
            });
        }

        const isAppError = err instanceof AppError;
        const statusCode = isAppError ? err.statusCode : 500;

        if (logger && statusCode >= 500) {
            logger.error(`${req.method} ${req.originalUrl}`, err);
        }

        res.status(statusCode).json({
            error: {
                type: isAppError ? err.name : 'InternalServerError',
                message: isAppError ? err.message : 'Internal server error'
            }
        });
    }
};

module.exports = createErrorHandler;
