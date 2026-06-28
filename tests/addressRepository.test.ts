import createSqliteDatabase from '../src/database/sqlite';
import initDatabase from '../src/database/initDatabase';
import createCurrencyRepository from '../src/repositories/currencyRepository';
import createAddressRepository from '../src/repositories/addressRepository';
import type { Database } from '../src/types/database';

let db: Database;
let addressRepository: ReturnType<typeof createAddressRepository>;
let currencyRepository: ReturnType<typeof createCurrencyRepository>;

beforeEach(async () => {
    db = createSqliteDatabase(':memory:');
    await initDatabase(db);
    addressRepository = createAddressRepository(db);
    currencyRepository = createCurrencyRepository(db);
});

afterEach(async () => {
    await db.close();
});

async function createCurrency(data = { name: 'Bitcoin', ticker: 'BTC' }) {
    return currencyRepository.create(data);
}

test('creates and finds address by id', async () => {
    const currency = await createCurrency();
    const item = await addressRepository.create({
        currencyId: currency.id,
        name: 'Main wallet',
        address: 'bc1qmainaddress'
    });

    expect(item).toEqual({
        id: 1,
        currencyId: currency.id,
        name: 'Main wallet',
        address: 'bc1qmainaddress',
        createdAt: expect.any(String),
        updatedAt: expect.any(String)
    });
    await expect(addressRepository.findById(1)).resolves.toEqual(item);
});

test('finds all addresses ordered by id', async () => {
    const currency = await createCurrency();

    await addressRepository.create({
        currencyId: currency.id,
        name: 'Main wallet',
        address: 'bc1qmainaddress'
    });
    await addressRepository.create({
        currencyId: currency.id,
        name: 'Savings wallet',
        address: 'bc1qsavingsaddress'
    });

    await expect(addressRepository.findAll()).resolves.toEqual([
        {
            id: 1,
            currencyId: currency.id,
            name: 'Main wallet',
            address: 'bc1qmainaddress',
            createdAt: expect.any(String),
            updatedAt: expect.any(String)
        },
        {
            id: 2,
            currencyId: currency.id,
            name: 'Savings wallet',
            address: 'bc1qsavingsaddress',
            createdAt: expect.any(String),
            updatedAt: expect.any(String)
        }
    ]);
});

test('updates existing address', async () => {
    const currency = await createCurrency();
    await addressRepository.create({
        currencyId: currency.id,
        name: 'Main wallet',
        address: 'bc1qmainaddress'
    });

    await expect(addressRepository.update(1, {
        currencyId: currency.id,
        name: 'Updated wallet',
        address: 'bc1qupdatedaddress'
    })).resolves.toEqual({
        id: 1,
        currencyId: currency.id,
        name: 'Updated wallet',
        address: 'bc1qupdatedaddress',
        createdAt: expect.any(String),
        updatedAt: expect.any(String)
    });
});

test('removes existing address', async () => {
    const currency = await createCurrency();
    await addressRepository.create({
        currencyId: currency.id,
        name: 'Main wallet',
        address: 'bc1qmainaddress'
    });

    await expect(addressRepository.remove(1)).resolves.toBe(true);
    await expect(addressRepository.findById(1)).resolves.toBeNull();
});