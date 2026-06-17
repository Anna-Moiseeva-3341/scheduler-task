const express = require('express');
const { validateNoQuery } = require('../validation/common');

function createBlockchainRouter(blockchainService) {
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

module.exports = createBlockchainRouter;
