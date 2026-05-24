const express = require('express');
const { ValidationError, NotFoundError } = require('../errors/errors');

function parseId(rawId) {
    const id = Number(rawId);

    if (!Number.isInteger(id) || id <= 0) {
        throw new ValidationError('id must be positive integer', id);
    }

    return id;
}

function validateCurrency(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw new ValidationError('currency payload must be an object');
    }

    if (typeof data.name !== 'string' || data.name.trim() === '') {
        throw new ValidationError('name must be non-empty string', data.name);
    }

    if (typeof data.ticker !== 'string' || data.ticker.trim() === '') {
        throw new ValidationError('ticker must be non-empty string', data.ticker);
    }

    return {
        name: data.name.trim(),
        ticker: data.ticker.trim().toUpperCase()
    };
}

function createCurrencyRouter(currencyStore) {
    const router = express.Router();

    router.get('/', (req, res) => {
        res.json(currencyStore.findAll());
    });

    router.get('/:id', (req, res, next) => {
        try {
            const item = currencyStore.findById(parseId(req.params.id));

            if (!item) {
                throw new NotFoundError('Currency item not found', req.params.id);
            }

            res.json(item);
        } catch (err) {
            next(err);
        }
    });

    router.post('/', (req, res, next) => {
        try {
            const item = currencyStore.create(validateCurrency(req.body));
            res.status(201).json(item);
        } catch (err) {
            next(err);
        }
    });

    router.put('/:id', (req, res, next) => {
        try {
            const id = parseId(req.params.id);
            const item = currencyStore.update(id, validateCurrency(req.body));

            if (!item) {
                throw new NotFoundError('Currency item not found', req.params.id);
            }

            res.json(item);
        } catch (err) {
            next(err);
        }
    });

    router.delete('/:id', (req, res, next) => {
        try {
            const id = parseId(req.params.id);
            const success = currencyStore.remove(id);

            if (!success) {
                throw new NotFoundError('Currency item not found', req.params.id);
            }

            res.status(204).send();
        } catch (err) {
            next(err);
        }
    });

    return router;
}

module.exports = createCurrencyRouter;
