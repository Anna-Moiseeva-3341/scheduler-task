const config = require('./src/config/config');
const Logger = require('./src/logger');
const Scheduler = require('./src/scheduler');

const createApp = require('./src/app');
const startServer = require('./src/server');

const createSqliteDatabase = require('./src/database/sqlite');
const initDatabase = require('./src/database/initDatabase');
const createCurrencyRepository = require('./src/repositories/currencyRepository');

const createPriceRepository = require('./src/repositories/priceRepository');
const createPriceSyncService = require('./src/services/priceSyncService');

const logger = new Logger(config.appName, console, config.logLevel);
const scheduler = new Scheduler(logger, config.defaultInterval);

async function bootstrap() {
    const db = createSqliteDatabase(config.databasePath);
    await initDatabase(db);

    const currencyRepository = createCurrencyRepository(db);
    const priceRepository = createPriceRepository(db);
    const app = createApp(config.jwtKey, { currencyRepository, logger, priceRepository });

    const priceSyncService = createPriceSyncService(currencyRepository, priceRepository, { logger });

    startServer(app, config.port, logger);
    logger.info(`CustomScheduler v${config.version} started`);
    scheduler.scheduleTask('price-sync', () => {
        priceSyncService.syncAll().catch((err) => {
            logger.error('Price sync failed', err);
        });
    }, config.defaultInterval);
}

bootstrap().catch((err) => {
    logger.error('Application startup failed', err);
    process.exit(1);
}); 