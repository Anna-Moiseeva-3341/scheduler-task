import config = require('./src/config/config');
import Logger = require('./src/logger');
import Scheduler = require('./src/scheduler');

import createApp = require('./src/app');
import startServer = require('./src/server');

import createSqliteDatabase = require('./src/database/sqlite');
import initDatabase = require('./src/database/initDatabase');
import createAddressRepository = require('./src/repositories/addressRepository');
import createCurrencyRepository = require('./src/repositories/currencyRepository');

import createPriceRepository = require('./src/repositories/priceRepository');
import createPriceHistoryRepository = require('./src/repositories/priceHistoryRepository');
import createBitcoinClient = require('./src/services/blockchainClients/bitcoinClient');
import createBlockchainService = require('./src/services/blockchainService');
import createPriceSyncService = require('./src/services/priceSyncService');
import createShutdown = require('./src/shutdown');

const logger = new Logger(config.appName, console, config.logLevel);
const scheduler = new Scheduler(logger, config.defaultInterval);
const shutdown = createShutdown(logger);

async function bootstrap() {
    const db = createSqliteDatabase(config.databasePath);
    await initDatabase(db);

    const addressRepository = createAddressRepository(db);
    const currencyRepository = createCurrencyRepository(db);
    const priceRepository = createPriceRepository(db);
    const priceHistoryRepository = createPriceHistoryRepository(db);
    const bitcoinClient = createBitcoinClient(global.fetch, config.bitcoinApiBaseUrl);
    const blockchainService = createBlockchainService({ BTC: bitcoinClient });
    const app = createApp(config.jwtKey, { addressRepository, blockchainService, currencyRepository, logger, priceHistoryRepository, priceRepository });

    const priceSyncService = createPriceSyncService(currencyRepository, priceRepository, { priceHistoryRepository });

    const server = startServer(app, config.port, logger);
    logger.info(`CustomScheduler v${config.version} started`);
    scheduler.scheduleTask('price-sync', () => {
        priceSyncService.syncAll().catch((err) => {
            logger.error('Price sync failed', err);
        });
    }, config.defaultInterval);

    return { server, db, scheduler };
}

bootstrap()
    .then((bootstrappedResources) => {
        const resources = bootstrappedResources;

        process.on('SIGINT', () => shutdown('SIGINT', resources));
        process.on('SIGTERM', () => shutdown('SIGTERM', resources));
    })
    .catch((err) => {
        logger.error('Application startup failed', err);
        process.exit(1);
    });
