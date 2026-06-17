const createApp = require('../../src/app');
const createSqliteDatabase = require('../../src/database/sqlite');
const initDatabase = require('../../src/database/initDatabase');
const createAddressRepository = require('../../src/repositories/addressRepository');
const createCurrencyRepository = require('../../src/repositories/currencyRepository');
const createPriceHistoryRepository = require('../../src/repositories/priceHistoryRepository');
const createPriceRepository = require('../../src/repositories/priceRepository');

async function createTestApp(jwtKey, dependencies = {}) {
    const db = createSqliteDatabase(':memory:');
    await initDatabase(db);

    const addressRepository = dependencies.addressRepository || createAddressRepository(db);
    const blockchainService = dependencies.blockchainService || {
        getHeight: async (currency) => ({
            currency,
            height: 1,
            updatedAt: new Date().toISOString()
        })
    };
    const currencyRepository = dependencies.currencyRepository || createCurrencyRepository(db);
    const priceHistoryRepository = dependencies.priceHistoryRepository || createPriceHistoryRepository(db);
    const priceRepository = dependencies.priceRepository || createPriceRepository(db);
    const app = createApp(jwtKey, { ...dependencies, addressRepository, blockchainService, currencyRepository, priceHistoryRepository, priceRepository });

    return { app, db, addressRepository, blockchainService, currencyRepository, priceHistoryRepository, priceRepository, close: () => db.close() };
}

module.exports = createTestApp;
