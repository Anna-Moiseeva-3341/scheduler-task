const { ValidationError } = require('../errors/errors');

const TICKER_PATTERN = /^[A-Z0-9]{1,20}$/;

function assertObject(value, message) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new ValidationError(message);
    }
}

function assertAllowedFields(value, allowedFields, context) {
    const allowed = new Set(allowedFields);
    const extraFields = Object.keys(value || {}).filter((field) => !allowed.has(field));

    if (extraFields.length > 0) {
        throw new ValidationError(`${context} contains unexpected fields: ${extraFields.join(', ')}`);
    }
}

function normalizeTicker(value, fieldName = 'ticker') {
    if (typeof value !== 'string' || value.trim() === '') {
        throw new ValidationError(`${fieldName} must be non-empty string`, value);
    }

    const ticker = value.trim().toUpperCase();

    if (!TICKER_PATTERN.test(ticker)) {
        throw new ValidationError(`${fieldName} must contain 1 to 20 letters or digits`, value);
    }

    return ticker;
}

function validateNoQuery(query) {
    assertAllowedFields(query, [], 'query');
}

module.exports = {
    assertAllowedFields,
    assertObject,
    normalizeTicker,
    validateNoQuery
};
