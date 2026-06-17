require('dotenv').config();

const createSqliteDatabase = require('../database/sqlite');
const initDatabase = require('../database/initDatabase');
const databasePath = process.env.DATABASE_PATH || './data/app.sqlite';

const Logger = require('../logger');
const logger = new Logger('CustomScheduler', console, process.env.LOG_LEVEL || 'info');

async function main() {
    const db = createSqliteDatabase(databasePath);

    try {
        await initDatabase(db);
        logger.info(`Database successfully initialized: ${databasePath}`);
    } finally {
        await db.close();
    }
}

main().catch((err) => {
    logger.error('Database initialization failed:', err);
    process.exit(1);
});