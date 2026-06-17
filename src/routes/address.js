const express = require('express');
const { ValidationError, NotFoundError } = require('../errors/errors');
const {
    assertAllowedFields,
    assertObject,
    validateNoQuery
} = require('../validation/common');

const ADDRESS_FIELDS = ['currencyId', 'name', 'address'];

function parseId(rawId) {
    const id = Number(rawId);

    if (!Number.isInteger(id) || id <= 0) {
        throw new ValidationError('id must be positive integer', id);
    }

    return id;
}

function parsePositiveInteger(value, fieldName) {
    const numberValue = Number(value);

    if (!Number.isInteger(numberValue) || numberValue <= 0) {
        throw new ValidationError(`${fieldName} must be positive integer`, value);
    }

    return numberValue;
}

function validateAddress(data) {
    assertObject(data, 'address payload must be an object');
    assertAllowedFields(data, ADDRESS_FIELDS, 'address payload');

    if (typeof data.name !== 'string' || data.name.trim() === '') {
        throw new ValidationError('name must be non-empty string', data.name);
    }

    if (typeof data.address !== 'string' || data.address.trim() === '') {
        throw new ValidationError('address must be non-empty string', data.address);
    }

    return {
        currencyId: parsePositiveInteger(data.currencyId, 'currencyId'),
        name: data.name.trim(),
        address: data.address.trim()
    };
}

async function assertCurrencyExists(currencyRepository, currencyId) {
    const currency = await currencyRepository.findById(currencyId);

    if (!currency) {
        throw new NotFoundError('Currency item not found', currencyId);
    }
}

function createAddressRouter(addressRepository, currencyRepository) {
    const router = express.Router();

    router.get('/', async (req, res, next) => {
        try {
            validateNoQuery(req.query);
            const items = await addressRepository.findAll();
            res.json(items);
        } catch (err) {
            next(err);
        }
    });

    router.get('/:id', async (req, res, next) => {
        try {
            validateNoQuery(req.query);
            const item = await addressRepository.findById(parseId(req.params.id));

            if (!item) {
                throw new NotFoundError('Address item not found', req.params.id);
            }

            res.json(item);
        } catch (err) {
            next(err);
        }
    });

    router.post('/', async (req, res, next) => {
        try {
            validateNoQuery(req.query);
            const data = validateAddress(req.body);
            await assertCurrencyExists(currencyRepository, data.currencyId);
            const item = await addressRepository.create(data);
            res.status(201).json(item);
        } catch (err) {
            next(err);
        }
    });

    router.put('/:id', async (req, res, next) => {
        try {
            validateNoQuery(req.query);
            const id = parseId(req.params.id);
            const existingItem = await addressRepository.findById(id);

            if (!existingItem) {
                throw new NotFoundError('Address item not found', req.params.id);
            }

            const data = validateAddress(req.body);
            await assertCurrencyExists(currencyRepository, data.currencyId);
            const item = await addressRepository.update(id, data);
            res.json(item);
        } catch (err) {
            next(err);
        }
    });

    router.delete('/:id', async (req, res, next) => {
        try {
            validateNoQuery(req.query);
            const id = parseId(req.params.id);
            const success = await addressRepository.remove(id);

            if (!success) {
                throw new NotFoundError('Address item not found', req.params.id);
            }

            res.status(204).send();
        } catch (err) {
            next(err);
        }
    });

    return router;
}

module.exports = createAddressRouter;
