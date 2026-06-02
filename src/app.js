const express = require('express');
const authMiddleware = require('./middleware/auth');
const createErrorHandler = require('./middleware/errorHandler');

const createCurrencyRouter = require('./routes/currency');
const createPriceRouter = require('./routes/price');
const createCurrencyService = require('./services/currencyService');

function createApp(jwtKey, dependencies = {}) {
    const app = express();
    const currencyRepository = dependencies.currencyRepository;

    if (!currencyRepository) {
        throw new Error('currencyRepository dependency is required');
    }

    const currencyService = dependencies.currencyService || createCurrencyService(currencyRepository, {
        fetchClient: dependencies.fetchClient,
        binanceBaseUrl: dependencies.binanceBaseUrl,
        binanceTimeoutMs: dependencies.binanceTimeoutMs,
        binanceRetries: dependencies.binanceRetries,
        binanceRetryDelayMs: dependencies.binanceRetryDelayMs
    });
    app.use(express.json());

    app.get('/status', authMiddleware(jwtKey), (req, res) => {
        res.status(200).send('ok');
    });

    app.use('/currency', authMiddleware(jwtKey), createCurrencyRouter(currencyRepository));
    app.use('/price', authMiddleware(jwtKey), createPriceRouter(currencyService));

    const { NotFoundError } = require('./errors/errors');
    app.use((req, res, next) => {
        next(new NotFoundError('Endpoint not found', req.originalUrl));
    });

    app.use(createErrorHandler(dependencies.logger));

    return app;
}

module.exports = createApp;