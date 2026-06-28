import express = require('express');
import type { NextFunction, Request, Response, Router } from 'express';
import errors = require('../errors/errors');
import validation = require('../validation/common');
import type { CreateCurrencyInput } from '../types/models';
import type { CurrencyRepository } from '../types/repositories';

const { ValidationError, NotFoundError } = errors;

type UnknownRecord = Record<string, unknown>;
type AssertObject = (value: unknown, message: string) => asserts value is UnknownRecord;

const assertObject: AssertObject = validation.assertObject;
const assertAllowedFields: (value: object | null | undefined, allowedFields: string[], context: string) => void = validation.assertAllowedFields;
const normalizeTicker: (value: unknown, fieldName?: string) => string = validation.normalizeTicker;
const validateNoQuery: (query: object | null | undefined) => void = validation.validateNoQuery;

const CURRENCY_FIELDS = ['name', 'ticker'];

function parseId(rawId: string): number {
    const id = Number(rawId);

    if (!Number.isInteger(id) || id <= 0) {
        throw new ValidationError('id must be positive integer', id);
    }

    return id;
}

function validateCurrency(data: unknown): CreateCurrencyInput {
    assertObject(data, 'currency payload must be an object');
    assertAllowedFields(data, CURRENCY_FIELDS, 'currency payload');

    if (typeof data.name !== 'string' || data.name.trim() === '') {
        throw new ValidationError('name must be non-empty string', data.name);
    }

    return {
        name: data.name.trim(),
        ticker: normalizeTicker(data.ticker)
    };
}

function createCurrencyRouter(currencyRepository: CurrencyRepository): Router {
    const router = express.Router();

    router.get('/', async (req: Request, res: Response, next: NextFunction) => {
        try {
            validateNoQuery(req.query);
            const items = await currencyRepository.findAll();
            res.json(items);
        } catch (err) {
            next(err);
        }
    });

    router.get('/:id', async (req: Request<{ id: string }>, res: Response, next: NextFunction) => {
        try {
            validateNoQuery(req.query);
            const item = await currencyRepository.findById(parseId(req.params.id));

            if (!item) {
                throw new NotFoundError('Currency item not found', req.params.id);
            }

            res.json(item);
        } catch (err) {
            next(err);
        }
    });

    router.post('/', async (req: Request, res: Response, next: NextFunction) => {
        try {
            validateNoQuery(req.query);
            const item = await currencyRepository.create(validateCurrency(req.body));
            res.status(201).json(item);
        } catch (err) {
            next(err);
        }
    });

    router.put('/:id', async (req: Request<{ id: string }>, res: Response, next: NextFunction) => {
        try {
            validateNoQuery(req.query);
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

    router.delete('/:id', async (req: Request<{ id: string }>, res: Response, next: NextFunction) => {
        try {
            validateNoQuery(req.query);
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

export = createCurrencyRouter;
