import express = require('express');
import type { Router } from 'express';
import errors = require('../errors/errors');
import validation = require('../validation/common');
import type { PriceHistoryQuery } from '../types/models';
import type { PriceService } from '../types/services';

const { ValidationError } = errors;
const { assertAllowedFields, normalizeTicker } = validation;

const PRICE_QUERY_FIELDS = ['currency'];
const PRICE_HISTORY_QUERY_FIELDS = ['currency', 'quote', 'from', 'to', 'limit'];
const DEFAULT_HISTORY_LIMIT = 100;
const MAX_HISTORY_LIMIT = 1000;

interface PriceQuery {
    currency: string;
}

function validatePriceQuery(query: Record<string, unknown>): PriceQuery {
    assertAllowedFields(query, PRICE_QUERY_FIELDS, 'query');

    return {
        currency: normalizeTicker(query.currency, 'currency')
    };
}

function parseOptionalDate(value: unknown, fieldName: string): string | null {
    if (value === undefined) {
        return null;
    }

    if (typeof value !== 'string' || value.trim() === '') {
        throw new ValidationError(`${fieldName} must be valid ISO date`, value);
    }

    const timestamp = Date.parse(value);

    if (!Number.isFinite(timestamp)) {
        throw new ValidationError(`${fieldName} must be valid ISO date`, value);
    }

    return new Date(timestamp).toISOString();
}

function parseLimit(value: unknown): number {
    if (value === undefined) {
        return DEFAULT_HISTORY_LIMIT;
    }

    const limit = Number(value);

    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_HISTORY_LIMIT) {
        throw new ValidationError(`limit must be integer between 1 and ${MAX_HISTORY_LIMIT}`, value);
    }

    return limit;
}

function validatePriceHistoryQuery(query: Record<string, unknown>): PriceHistoryQuery {
    assertAllowedFields(query, PRICE_HISTORY_QUERY_FIELDS, 'query');

    const from = parseOptionalDate(query.from, 'from');
    const to = parseOptionalDate(query.to, 'to');

    if (from && to && from > to) {
        throw new ValidationError('from must be before or equal to to', query.from);
    }

    return {
        currency: normalizeTicker(query.currency, 'currency'),
        quote: query.quote === undefined ? null : normalizeTicker(query.quote, 'quote'),
        from,
        to,
        limit: parseLimit(query.limit)
    };
}

function createPriceRouter(priceService: PriceService): Router {
    const router = express.Router();

    router.get('/history', async (req, res, next) => {
        try {
            const query = validatePriceHistoryQuery(req.query);
            const result = await priceService.findPriceHistoryByCurrency(query);
            res.json(result);
        } catch (err) {
            next(err);
        }
    });

    router.get('/', async (req, res, next) => {
        try {
            const query = validatePriceQuery(req.query);
            const result = await priceService.findPricesByCurrency(query.currency);
            res.json(result);
        } catch (err) {
            next(err);
        }
    });

    return router;
}

export = createPriceRouter;