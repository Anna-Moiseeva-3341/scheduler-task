const config = require('./src/config/config');
const Logger = require('./src/logger');
const Scheduler = require('./src/scheduler');

const createApp = require('./src/app');
const startServer = require('./src/server');

const createSqliteDatabase = require('./src/database/sqlite');
const initDatabase = require('./src/database/initDatabase');
const createAddressRepository = require('./src/repositories/addressRepository');
const createCurrencyRepository = require('./src/repositories/currencyRepository');

const createPriceRepository = require('./src/repositories/priceRepository');
const createPriceHistoryRepository = require('./src/repositories/priceHistoryRepository');
const createBitcoinClient = require('./src/services/blockchainClients/bitcoinClient');
const createBlockchainService = require('./src/services/blockchainService');
const createPriceSyncService = require('./src/services/priceSyncService');

const createShutdown = require('./src/shutdown');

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

    const priceSyncService = createPriceSyncService(currencyRepository, priceRepository, { logger, priceHistoryRepository });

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
