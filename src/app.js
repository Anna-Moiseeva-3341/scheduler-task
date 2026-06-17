const express = require('express');
const authMiddleware = require('./middleware/auth');
const createErrorHandler = require('./middleware/errorHandler');

const createCurrencyRouter = require('./routes/currency');
const createAddressRouter = require('./routes/address');
const createBlockchainRouter = require('./routes/blockchain');
const createPriceRouter = require('./routes/price');
const createPriceService = require('./services/priceService');
const { validateNoQuery } = require('./validation/common');

const { ConfigurationError, NotFoundError } = require('./errors/errors');

function createApp(jwtKey, dependencies = {}) {
    const app = express();
    const currencyRepository = dependencies.currencyRepository;

    if (!currencyRepository) {
        throw new ConfigurationError('currencyRepository dependency is required');
    }

    const priceRepository = dependencies.priceRepository;
    const priceHistoryRepository = dependencies.priceHistoryRepository;
    const addressRepository = dependencies.addressRepository;
    const blockchainService = dependencies.blockchainService;

    if (!addressRepository) {
        throw new ConfigurationError('addressRepository dependency is required');
    }

    if (!blockchainService) {
        throw new ConfigurationError('blockchainService dependency is required');
    }

    if (!priceHistoryRepository && !dependencies.priceService) {
        throw new ConfigurationError('priceHistoryRepository dependency is required');
    }

    const priceService = dependencies.priceService || createPriceService(currencyRepository, priceRepository, priceHistoryRepository);
    app.use(express.json());

    app.get('/status', authMiddleware(jwtKey), (req, res, next) => {
        try {
            validateNoQuery(req.query);
            res.status(200).send('ok');
        } catch (err) {
            next(err);
        }
    });

    app.use('/currency', authMiddleware(jwtKey), createCurrencyRouter(currencyRepository));
    app.use('/address', authMiddleware(jwtKey), createAddressRouter(addressRepository, currencyRepository));
    app.use('/blockchain', authMiddleware(jwtKey), createBlockchainRouter(blockchainService));
    app.use('/price', authMiddleware(jwtKey), createPriceRouter(priceService));

    app.use((req, res, next) => {
        next(new NotFoundError('Endpoint not found', req.originalUrl));
    });

    app.use(createErrorHandler(dependencies.logger));

    return app;
}

module.exports = createApp;
