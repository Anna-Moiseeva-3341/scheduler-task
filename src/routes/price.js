const express = require('express');

function createPriceRouter(priceService) {
    const router = express.Router();

    router.get('/', async (req, res, next) => {
        try {
            const result = await priceService.findPricesByCurrency(req.query.currency);
            res.json(result);
        } catch (err) {
            next(err);
        }
    });

    return router;
}

module.exports = createPriceRouter;