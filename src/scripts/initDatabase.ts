import createSqliteDatabase = require('../database/sqlite');
import initDatabase = require('../database/initDatabase');
import config = require('../config/config');
import Logger = require('../logger');

const logger = new Logger('CustomScheduler', console, config.logLevel);

async function main(): Promise<void> {
    const db = createSqliteDatabase(config.databasePath);

    try {
        await initDatabase(db);
        logger.info(`Database successfully initialized: ${config.databasePath}`);
    } finally {
        await db.close();
    }
}

main().catch((err: unknown) => {
    logger.error('Database initialization failed:', err);
    process.exit(1);
});