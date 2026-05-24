const { AppError } = require('../errors/errors');

function errorHandler(err, req, res, next) {
    const statusCode = err.statusCode || 500;
    
    res.status(statusCode).json({
        error: {
            type: err.name || 'InternalServerError',
            message: err.message
        }
    });
};

module.exports = errorHandler;