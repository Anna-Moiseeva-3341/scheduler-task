import type { Application } from 'express';
import createApp from '../../src/app';
import createSqliteDatabase from '../../src/database/sqlite';
import initDatabase from '../../src/database/initDatabase';
import createAddressRepository from '../../src/repositories/addressRepository';
import createCurrencyRepository from '../../src/repositories/currencyRepository';
import createPriceHistoryRepository from '../../src/repositories/priceHistoryRepository';
import createPriceRepository from '../../src/repositories/priceRepository';
import type { Database } from '../../src/types/database';
import type { BlockchainService } from '../../src/types/services';

type AddressRepository = ReturnType<typeof createAddressRepository>;
type CurrencyRepository = ReturnType<typeof createCurrencyRepository>;
type PriceRepository = ReturnType<typeof createPriceRepository>;
type PriceHistoryRepository = ReturnType<typeof createPriceHistoryRepository>;

interface TestAppContext {
    app: Application;
    db: Database;
    addressRepository: AddressRepository;
    blockchainService: BlockchainService;
    currencyRepository: CurrencyRepository;
    priceRepository: PriceRepository;
    priceHistoryRepository: PriceHistoryRepository;
    close(): Promise<void>;
}

interface TestAppDependencies {
    addressRepository?: AddressRepository;
    blockchainService?: BlockchainService;
    currencyRepository?: CurrencyRepository;
    priceRepository?: PriceRepository;
    priceHistoryRepository?: PriceHistoryRepository;
}

async function createTestApp(
    jwtKey: string, 
    dependencies: Partial<TestAppDependencies> = {}
): Promise<TestAppContext> {
    const db = createSqliteDatabase(':memory:');
    await initDatabase(db);

    const addressRepository = dependencies.addressRepository || createAddressRepository(db);
    const blockchainService = dependencies.blockchainService || {
        getHeight: async (currency: unknown) => ({
            currency: String(currency),
            height: 1,
            updatedAt: new Date().toISOString()
        }),
        getBalance: async (currency: unknown, address: string) => ({
            currency: String(currency),
            address,
            confirmedSats: 0,
            mempoolSats: 0,
            totalSats: 0,
            updatedAt: new Date().toISOString()
        })
    };
    const currencyRepository = dependencies.currencyRepository || createCurrencyRepository(db);
    const priceHistoryRepository = dependencies.priceHistoryRepository || createPriceHistoryRepository(db);
    const priceRepository = dependencies.priceRepository || createPriceRepository(db);
    const app = createApp(jwtKey, { ...dependencies, addressRepository, blockchainService, currencyRepository, priceHistoryRepository, priceRepository });

    return { app, db, addressRepository, blockchainService, currencyRepository, priceHistoryRepository, priceRepository, close: () => db.close() };
}

export default createTestApp;
