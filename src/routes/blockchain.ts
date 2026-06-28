import express = require('express');
import type { Router } from 'express';
import validation = require('../validation/common');
import type { BlockchainService } from '../types/services';

const { validateNoQuery } = validation;

function createBlockchainRouter(blockchainService: BlockchainService): Router {
    const router = express.Router();

    router.get('/:currency/height', async (req, res, next) => {
        try {
            validateNoQuery(req.query);
            const result = await blockchainService.getHeight(req.params.currency);
            res.json(result);
        } catch (err) {
            next(err);
        }
    });

    router.get('/:currency/address/:address/balance', async (req, res, next) => {
        try {
            validateNoQuery(req.query);
            const result = await blockchainService.getBalance(req.params.currency, req.params.address);
            res.json(result);
        } catch (err) {
            next(err);
        }
    });

    return router;
}

export = createBlockchainRouter;