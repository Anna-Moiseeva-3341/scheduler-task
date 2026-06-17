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

function createCurrencyRouter(currencyRepository) {
    const router = express.Router();

    router.get('/', async (req, res, next) => {
        try {
            const items = await currencyRepository.findAll();
            res.json(items);
        } catch (err) {
            next(err);
        }
    });

    router.get('/:id', async (req, res, next) => {
        try {
            const item = await currencyRepository.findById(parseId(req.params.id));

            if (!item) {
                throw new NotFoundError('Currency item not found', req.params.id);
            }

            res.json(item);
        } catch (err) {
            next(err);
        }
    });

    router.post('/', async (req, res, next) => {
        try {
            const item = await currencyRepository.create(validateCurrency(req.body));
            res.status(201).json(item);
        } catch (err) {
            next(err);
        }
    });

    router.put('/:id', async (req, res, next) => {
        try {
            const id = parseId(req.params.id);
            const item = await currencyRepository.update(id, validateCurrency(req.body));

            if (!item) {
                throw new NotFoundError('Currency item not found', req.params.id);
            }

            res.json(item);
        } catch (err) {
            next(err);
        }
    });

    router.delete('/:id', async (req, res, next) => {
        try {
            const id = parseId(req.params.id);
            const success = await currencyRepository.remove(id);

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
