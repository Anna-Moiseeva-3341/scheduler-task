class AppError extends Error {
    constructor(message, statusCode = 500) {
        super(message);

        this.statusCode = statusCode;
        this.name = this.constructor.name;
    }
}

class ValidationError extends AppError {
    constructor(message, invalidField = null) {
        const fullMsg = invalidField ? `${message} (Field: ${invalidField})` : message;
        super(fullMsg, 400);
        this.invalidField = invalidField;
    }
}

class NotFoundError extends AppError {
    constructor(message, resourceName) {
        const fullMsg = resourceName ? `${message} (Resource: ${resourceName})` : message;
        super(fullMsg, 404);
        this.resourceName = resourceName;
    }
}

class UnauthorizedError extends AppError {
    constructor(message = 'Unauthorized') {
        super(message, 401);
    }
}

class ForbiddenError extends AppError {
    constructor(message = 'Forbidden: Access is denied') {
        super(message, 403);
    }
}

class ConfigurationError extends AppError {
    constructor(message, validationErrors = []) {
        super(message);
        this.validationErrors = validationErrors;
    }
}

class ConflictError extends AppError {
    constructor(message, fields = []) {
        super(message, 409);
        this.fields = fields;
    }
}

class DatabaseError extends AppError {
    constructor(message = 'Database operation failed') {
        super(message, 500);
    }
}

class ExternalServiceError extends AppError {
    constructor(message = 'External service request failed') {
        super(message, 502);
    }
}

module.exports = { AppError, ValidationError, NotFoundError, UnauthorizedError, ForbiddenError, ConfigurationError, ConflictError, DatabaseError, ExternalServiceError };