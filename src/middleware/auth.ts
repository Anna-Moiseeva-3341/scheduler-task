import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { JwtPayload } from 'jsonwebtoken';
import jwt = require('jsonwebtoken');
import errors = require('../errors/errors');

const { UnauthorizedError, ForbiddenError } = errors;

type AuthenticatedRequest = Request & {
    user?: string | JwtPayload;
};

function authMiddleware(jwtKey: string): RequestHandler {
    return (req: Request, _res: Response, next: NextFunction): void => {
        try {
            const authHeader = req.get('authorization');

            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                throw new UnauthorizedError('Missing authorization header');
            }

            const token = authHeader.split(' ')[1];
            if (!token) {
                throw new UnauthorizedError('Token is missing');
            }

            (req as AuthenticatedRequest).user = jwt.verify(token, jwtKey);
            next();
        } catch (err) {
            if (err instanceof UnauthorizedError) {
                next(err);
                return;
            }

            next(new ForbiddenError('Invalid or expired token'));
        }
    };
};

export = authMiddleware;