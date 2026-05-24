const jwt = require('jsonwebtoken');
const { UnauthorizedError, ForbiddenError } = require('../errors/errors');

function authMiddleware(jwtKey) {
    return (req, res, next) => {
        try {
            const authHeader = req.get('authorization');

            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                throw new UnauthorizedError('Missing authorization header');
            }

            const token = authHeader.split(' ')[1];
            if (!token) {
                throw new UnauthorizedError('Token is missing');
            }

            req.user = jwt.verify(token, jwtKey);
            next();
        } catch (err) {
            if (err instanceof UnauthorizedError) {
                return next(err);
            }

            return next(new ForbiddenError('Invalid or expired token'));
        }
    };
};

module.exports = authMiddleware;