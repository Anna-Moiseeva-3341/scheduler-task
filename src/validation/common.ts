import errors = require('../errors/errors');

const { ValidationError } = errors;

const TICKER_PATTERN = /^[A-Z0-9]{1,20}$/;

type UnknownRecord = Record<string, unknown>;

function assertObject(value: unknown, message: string): asserts value is UnknownRecord {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new ValidationError(message);
    }
}

function assertAllowedFields(value: object | null | undefined, allowedFields: string[], context: string): void {
    const allowed = new Set(allowedFields);
    const extraFields = Object.keys(value || {}).filter((field) => !allowed.has(field));

    if (extraFields.length > 0) {
        throw new ValidationError(`${context} contains unexpected fields: ${extraFields.join(', ')}`);
    }
}

function normalizeTicker(value: unknown, fieldName = 'ticker'): string {
    if (typeof value !== 'string' || value.trim() === '') {
        throw new ValidationError(`${fieldName} must be non-empty string`, value);
    }

    const ticker = value.trim().toUpperCase();

    if (!TICKER_PATTERN.test(ticker)) {
        throw new ValidationError(`${fieldName} must contain 1 to 20 letters or digits`, value);
    }

    return ticker;
}

function validateNoQuery(query: object | null | undefined): void {
    assertAllowedFields(query, [], 'query');
}

export {
    assertAllowedFields,
    assertObject,
    normalizeTicker,
    validateNoQuery
};