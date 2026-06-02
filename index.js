const config = require('./src/config/config');
const Logger = require('./src/logger');
const Scheduler = require('./src/scheduler');

const createApp = require('./src/app');
const startServer = require('./src/server');

const createSqliteDatabase = require('./src/database/sqlite');
const initDatabase = require('./src/database/initDatabase');
const createCurrencyRepository = require('./src/repositories/currencyRepository');

const logger = new Logger(config.appName, console, config.logLevel);
const scheduler = new Scheduler(logger, config.defaultInterval);

const mainTask = () => {
    const reqId = Math.floor(Math.random() * 100);
    logger.debug('Starting main task func', { reqId });

    try {
        logger.info('Main task executed successfully', { reqId });
    } catch (err) {
        logger.error('Task failed', err, { reqId });
    }
};

async function bootstrap() {
    const db = createSqliteDatabase(config.databasePath);
    await initDatabase(db);

    const currencyRepository = createCurrencyRepository(db);
    const app = createApp(config.jwtKey, { currencyRepository, logger });

    startServer(app, config.port, logger);
    logger.info(`CustomScheduler v${config.version} started`);
    scheduler.scheduleTask('main', mainTask);
}

bootstrap().catch((err) => {
    logger.error('Application startup failed', err);
    process.exit(1);
});