const createApp = require('../../src/app');
const createSqliteDatabase = require('../../src/database/sqlite');
const initDatabase = require('../../src/database/initDatabase');
const createCurrencyRepository = require('../../src/repositories/currencyRepository');

async function createTestApp(jwtKey, dependencies = {}) {
    const db = createSqliteDatabase(':memory:');
    await initDatabase(db);

    const currencyRepository = dependencies.currencyRepository || createCurrencyRepository(db);
    const app = createApp(jwtKey, { ...dependencies, currencyRepository });

    return { app, db, currencyRepository, close: () => db.close() };
}

module.exports = createTestApp;
