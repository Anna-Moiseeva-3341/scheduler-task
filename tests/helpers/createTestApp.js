const createApp = require('../../src/app');
const createSqliteDatabase = require('../../src/database/sqlite');
const initDatabase = require('../../src/database/initDatabase');
const createCurrencyRepository = require('../../src/repositories/currencyRepository');
const createPriceRepository = require('../../src/repositories/priceRepository');

async function createTestApp(jwtKey, dependencies = {}) {
    const db = createSqliteDatabase(':memory:');
    await initDatabase(db);

    const currencyRepository = dependencies.currencyRepository || createCurrencyRepository(db);
    const priceRepository = dependencies.priceRepository || createPriceRepository(db);
    const app = createApp(jwtKey, { ...dependencies, currencyRepository, priceRepository });

    return { app, db, currencyRepository, priceRepository, close: () => db.close() };
}

module.exports = createTestApp;
