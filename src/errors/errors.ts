class AppError extends Error {
    statusCode: number;

    constructor(message: string, statusCode = 500) {
        super(message);

        this.statusCode = statusCode;
        this.name = this.constructor.name;
    }
}

class ValidationError extends AppError {
    invalidField: unknown;

    constructor(message: string, invalidField: unknown = null) {
        const fullMsg = invalidField ? `${message} (Field: ${invalidField})` : message;
        super(fullMsg, 400);
        this.invalidField = invalidField;
    }
}

class NotFoundError extends AppError {
    resourceName: unknown;

    constructor(message: string, resourceName: unknown) {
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
    validationErrors: string[];

    constructor(message: string, validationErrors: string[] = []) {
        super(message);
        this.validationErrors = validationErrors;
    }
}

class ConflictError extends AppError {
    fields: string[];

    constructor(message: string, fields: string[] = []) {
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

const errors = {
    AppError,
    ValidationError,
    NotFoundError,
    UnauthorizedError,
    ForbiddenError,
    ConfigurationError,
    ConflictError,
    DatabaseError,
    ExternalServiceError
};

export = errors;