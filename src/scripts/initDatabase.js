const createSqliteDatabase = require('../database/sqlite');
const initDatabase = require('../database/initDatabase');
const config = require('../config/config');

const Logger = require('../logger');
const logger = new Logger('CustomScheduler', console, config.logLevel);

async function main() {
    const db = createSqliteDatabase(config.databasePath);

    try {
        await initDatabase(db);
        logger.info(`Database successfully initialized: ${config.databasePath}`);
    } finally {
        await db.close();
    }
}

main().catch((err) => {
    logger.error('Database initialization failed:', err);
    process.exit(1);
});
