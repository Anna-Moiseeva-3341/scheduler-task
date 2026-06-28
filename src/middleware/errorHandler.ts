import type { ErrorRequestHandler, NextFunction, Request, Response } from 'express';
import errors = require('../errors/errors');

const { AppError } = errors;

interface LoggerLike {
    error(message: string, errObj?: unknown): void;
}

function hasErrorType(err: unknown, type: string): boolean {
    return (
        typeof err === 'object' &&
        err !== null &&
        'type' in err &&
        (err as { type?: unknown }).type === type
    );
}

function createErrorHandler(logger?: LoggerLike):
ErrorRequestHandler {
    return function errorHandler(
        err: unknown,
        req: Request,
        res: Response,
        _next: NextFunction
    ): void {
        if (hasErrorType(err, 'entity.parse.failed')) {
            res.status(400).json({
                error: {
                    type: 'ValidationError',
                    message: 'Request body must be a valid JSON'
                }
            });
            return;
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
    };
}

export = createErrorHandler;