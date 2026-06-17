const request = require('supertest');
const jwt = require('jsonwebtoken');

const jwtKey = 'test-key';

const createTestAppContext = require('./helpers/createTestApp');
let context;

beforeEach(async () => {
    context = await createTestApp(jwtKey);
});

afterEach(async () => {
    await context.close();
});

async function createTestApp(fetchClient, dependencies = {}) {
    return createTestAppContext(jwtKey, {
        fetchClient,
        binanceBaseUrl: 'https://binance.test',
        binanceRetryDelayMs: 0,
        ...dependencies
    });
}

function authHeader() {
    const token = jwt.sign({ userId: 1 }, jwtKey);
    return `Bearer ${token}`;
}

async function createCurrency(app, data) {
    return request(app)
        .post('/currency')
        .set('Authorization', authHeader())
        .send(data);
}

test('GET /price returns Binance rates for stored ticker', async () => {
    await createCurrency(context.app, { name: 'Bitcoin', ticker: 'btc' });

    await context.priceRepository.upsert([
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

    const response = await request(context.app)
        .get('/price')
        .query({ currency: 'btc' })
        .set('Authorization', authHeader());

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
        currency: {
            id: 1,
            name: 'Bitcoin',
            ticker: 'BTC'
        },
        rates: [
            {
                symbol: 'BTCUSDT',
                baseAsset: 'BTC',
                quoteAsset: 'USDT',
                price: '10000.00000000',
                updatedAt: expect.any(String)
            },
            {
                symbol: 'ETHBTC',
                baseAsset: 'ETH',
                quoteAsset: 'BTC',
                price: '0.90050000',
                updatedAt: expect.any(String)
            }
        ]
    });
});

test('GET /price returns empty rates when ticker has no cached prices', async () => {
    await createCurrency(context.app, { name: 'Bitcoin', ticker: 'btc' });

    const response = await request(context.app)
        .get('/price')
        .query({ currency: 'BTC' })
        .set('Authorization', authHeader());

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
        currency: {
            id: 1,
            name: 'Bitcoin',
            ticker: 'BTC'
        },
        rates: []
    });
});

test('GET /price returns 404 when ticker is not stored', async () => {
    const response = await request(context.app)
        .get('/price')
        .query({ currency: 'BTC' })
        .set('Authorization', authHeader());

    expect(response.status).toBe(404);
});

test('GET /price returns 400 without currency parameter', async () => {
    const response = await request(context.app)
        .get('/price')
        .set('Authorization', authHeader());

    expect(response.status).toBe(400);
});

test('GET /price returns 400 for unexpected query parameter', async () => {
    const response = await request(context.app)
        .get('/price')
        .query({ currency: 'BTC', include: 'all' })
        .set('Authorization', authHeader());

    expect(response.status).toBe(400);
});

test('GET /price/history returns price history for stored ticker', async () => {
    await createCurrency(context.app, { name: 'Bitcoin', ticker: 'btc' });

    await context.priceHistoryRepository.insertMany([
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

    const response = await request(context.app)
        .get('/price/history')
        .query({ currency: 'btc' })
        .set('Authorization', authHeader());

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
        currency: {
            id: 1,
            name: 'Bitcoin',
            ticker: 'BTC'
        },
        rates: [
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
        ]
    });
});

test('GET /price/history returns 404 when ticker is not stored', async () => {
    const response = await request(context.app)
        .get('/price/history')
        .query({ currency: 'BTC' })
        .set('Authorization', authHeader());

    expect(response.status).toBe(404);
});