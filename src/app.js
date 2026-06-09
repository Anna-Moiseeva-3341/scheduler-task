const express = require('express');
const authMiddleware = require('./middleware/auth');
const createErrorHandler = require('./middleware/errorHandler');

const createCurrencyRouter = require('./routes/currency');
const createPriceRouter = require('./routes/price');
const createPriceService = require('./services/priceService');

const { ConfigurationError, NotFoundError } = require('./errors/errors');

function createApp(jwtKey, dependencies = {}) {
    const app = express();
    const currencyRepository = dependencies.currencyRepository;

    if (!currencyRepository) {
        throw new ConfigurationError('currencyRepository dependency is required');
    }

    const priceRepository = dependencies.priceRepository;

    const priceService = dependencies.priceService || createPriceService(currencyRepository, priceRepository);
    app.use(express.json());

    app.get('/status', authMiddleware(jwtKey), (req, res) => {
        res.status(200).send('ok');
    });

    app.use('/currency', authMiddleware(jwtKey), createCurrencyRouter(currencyRepository));
    app.use('/price', authMiddleware(jwtKey), createPriceRouter(priceService));

    app.use((req, res, next) => {
        next(new NotFoundError('Endpoint not found', req.originalUrl));
    });

    app.use(createErrorHandler(dependencies.logger));

    return app;
}

module.exports = createApp;