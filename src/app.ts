import express = require('express');
import type { Application, NextFunction, Request, Response } from 'express';

import authMiddleware = require('./middleware/auth');
import createErrorHandler = require('./middleware/errorHandler');
import createCurrencyRouter = require('./routes/currency');
import createAddressRouter = require('./routes/address');
import createBlockchainRouter = require('./routes/blockchain');
import createPriceRouter = require('./routes/price');
import createPriceService = require('./services/priceService');
import validation = require('./validation/common');
import errors = require('./errors/errors');

import type {
    AddressRepository,
    CurrencyRepository,
    PriceHistoryRepository,
    PriceRepository
} from './types/repositories';
import type { BlockchainService, PriceService } from './types/services';

const { validateNoQuery } = validation;
const { ConfigurationError, NotFoundError } = errors;

interface AppDependencies {
    addressRepository?: AddressRepository;
    blockchainService?: BlockchainService;
    currencyRepository?: CurrencyRepository;
    logger?: Parameters<typeof createErrorHandler>[0];
    priceHistoryRepository?: PriceHistoryRepository;
    priceRepository?: PriceRepository;
    priceService?: PriceService;
}

function createApp(jwtKey: string, dependencies: AppDependencies = {}): Application {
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

    let priceService = dependencies.priceService;
    if (!priceService) {
        if (!priceRepository) {
            throw new ConfigurationError('priceRepository dependency is required');
        }

        if (!priceHistoryRepository) {
            throw new ConfigurationError('priceHistoryRepository dependency is required');
        }

        priceService = createPriceService(currencyRepository, priceRepository, priceHistoryRepository);
    }
    app.use(express.json());

    app.get('/status', authMiddleware(jwtKey), (req: Request, res: Response, next: NextFunction) => {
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

export = createApp;
