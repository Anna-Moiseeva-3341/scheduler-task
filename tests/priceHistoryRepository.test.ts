import createSqliteDatabase from '../src/database/sqlite';
import initDatabase from '../src/database/initDatabase';
import createPriceHistoryRepository from '../src/repositories/priceHistoryRepository';
import type { Database } from '../src/types/database';
import type { PriceHistory } from '../src/types/models';

let db: Database;
let repository: ReturnType<typeof createPriceHistoryRepository>;

beforeEach(async () => {
    db = createSqliteDatabase(':memory:');
    await initDatabase(db);
    repository = createPriceHistoryRepository(db);
});

afterEach(async () => {
    await db.close();
});

async function insertHistory(item: PriceHistory) {
    await db.run(`
        INSERT INTO price_history (symbol, base_asset, quote_asset, price, fetched_at)
        VALUES (?, ?, ?, ?, ?)
    `, [item.symbol, item.baseAsset, item.quoteAsset, item.price, item.fetchedAt]);
}

test('insertMany stores price history rows', async () => {
    await repository.insertMany([
        {
            symbol: 'BTCUSDT',
            baseAsset: 'BTC',
            quoteAsset: 'USDT',
            price: '10000.00000000'
        },
        {
            symbol: 'ETHBTC',
            baseAsset: 'ETH',
            quoteAsset: 'BTC',
            price: '0.90050000'
        }
    ]);

    await expect(repository.findByCurrency({
        currency: 'BTC',
        limit: 10
    })).resolves.toEqual([
        {
            symbol: 'BTCUSDT',
            baseAsset: 'BTC',
            quoteAsset: 'USDT',
            price: '10000.00000000',
            fetchedAt: expect.any(String)
        },
        {
            symbol: 'ETHBTC',
            baseAsset: 'ETH',
            quoteAsset: 'BTC',
            price: '0.90050000',
            fetchedAt: expect.any(String)
        }
    ]);
});

test('findByCurrency filters by quote asset and time range', async () => {
    await insertHistory({
        symbol: 'BTCUSDT',
        baseAsset: 'BTC',
        quoteAsset: 'USDT',
        price: '10000.00000000',
        fetchedAt: '2026-06-16T10:00:00.000Z'
    });
    await insertHistory({
        symbol: 'BTCUSDT',
        baseAsset: 'BTC',
        quoteAsset: 'USDT',
        price: '10100.00000000',
        fetchedAt: '2026-06-17T10:00:00.000Z'
    });
    await insertHistory({
        symbol: 'ETHBTC',
        baseAsset: 'ETH',
        quoteAsset: 'BTC',
        price: '0.90050000',
        fetchedAt: '2026-06-17T10:00:00.000Z'
    });

    await expect(repository.findByCurrency({
        currency: 'BTC',
        quote: 'USDT',
        from: '2026-06-17T00:00:00.000Z',
        to: '2026-06-17T23:59:59.999Z',
        limit: 10
    })).resolves.toEqual([
        {
            symbol: 'BTCUSDT',
            baseAsset: 'BTC',
            quoteAsset: 'USDT',
            price: '10100.00000000',
            fetchedAt: '2026-06-17T10:00:00.000Z'
        }
    ]);
});