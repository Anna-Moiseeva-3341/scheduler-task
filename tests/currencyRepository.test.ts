import createSqliteDatabase from '../src/database/sqlite';
import initDatabase from '../src/database/initDatabase';
import createCurrencyRepository from '../src/repositories/currencyRepository';
import type { Database } from '../src/types/database';

let db: Database;
let repository: ReturnType<typeof createCurrencyRepository>;

beforeEach(async () => {
    db = createSqliteDatabase(':memory:');
    await initDatabase(db);
    repository = createCurrencyRepository(db);
});

afterEach(async () => {
    await db.close();
});

test('creates and finds currency by id', async () => {
    const item = await repository.create({ name: 'US Dollar', ticker: 'USD' });

    expect(item).toEqual({ id: 1, name: 'US Dollar', ticker: 'USD' });
    await expect(repository.findById(1)).resolves.toEqual(item);
});

test('finds all currencies ordered by id', async () => {
    await repository.create({ name: 'US Dollar', ticker: 'USD' });
    await repository.create({ name: 'Euro', ticker: 'EUR' });

    await expect(repository.findAll()).resolves.toEqual([
        { id: 1, name: 'US Dollar', ticker: 'USD' },
        { id: 2, name: 'Euro', ticker: 'EUR' }
    ]);
});

test('finds currency by ticker', async () => {
    const item = await repository.create({ name: 'US Dollar', ticker: 'USD' });

    expect(item).toEqual({ id: 1, name: 'US Dollar', ticker: 'USD' });
    await expect(repository.findByTicker('USD')).resolves.toEqual(item);
    await expect(repository.findByTicker('BTC')).resolves.toBeNull();
});

test('updates existing currency', async () => {
    await repository.create({ name: 'US Dollar', ticker: 'USD' });

    await expect(repository.update(1, { name: 'Euro', ticker: 'EUR' })).resolves.toEqual({
        id: 1,
        name: 'Euro',
        ticker: 'EUR'
    });
});

test('returns null when updating missing currency', async () => {
    await expect(repository.update(10, { name: 'Euro', ticker: 'EUR' })).resolves.toBeNull();
});

test('removes existing currency', async () => {
    await repository.create({ name: 'US Dollar', ticker: 'USD' });

    await expect(repository.remove(1)).resolves.toBe(true);
    await expect(repository.findById(1)).resolves.toBeNull();
});

test('returns false when removing missing currency', async () => {
    await expect(repository.remove(10)).resolves.toBe(false);
});

test('rejects duplicate ticker', async () => {
    await repository.create({ name: 'US Dollar', ticker: 'USD' });

    await expect(repository.create({ name: 'New Dollar', ticker: 'USD' })).rejects.toThrow();
});