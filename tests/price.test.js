const request = require('supertest');
const jwt = require('jsonwebtoken');
const createApp = require('../src/app');
const createCurrencyStore = require('../src/repositories/currencyStore');

const jwtKey = 'test-key';

function authHeader() {
    const token = jwt.sign({ userId: 1 }, jwtKey);
    return `Bearer ${token}`;
}

function createJsonResponse(data, status = 200) {
    return {
        ok: status >= 200 && status < 300,
        status,
        json: async () => data
    };
}

function createFetchClient() {
    return jest.fn(async (url) => {
        if (url.includes('/api/v3/exchangeInfo')) {
            return createJsonResponse({
                symbols: [
                    {
                        symbol: 'BTCUSDT',
                        baseAsset: 'BTC',
                        quoteAsset: 'USDT'
                    },
                    {
                        symbol: 'ETHBTC',
                        baseAsset: 'ETH',
                        quoteAsset: 'BTC'
                    },
                    {
                        symbol: 'ETHUSDT',
                        baseAsset: 'ETH',
                        quoteAsset: 'USDT'
                    }
                ]
            });
        }

        if (url.includes('/api/v3/ticker/price')) {
            return createJsonResponse([
                { symbol: 'BTCUSDT', price: '101000.00000000' },
                { symbol: 'ETHBTC', price: '0.03100000' },
                { symbol: 'ETHUSDT', price: '3131.00000000' }
            ]);
        }

        throw new Error(`Unexpected url: ${url}`);
    });
}

function createTestApp(fetchClient) {
    return createApp(jwtKey, {
        currencyStore: createCurrencyStore(),
        fetchClient,
        binanceBaseUrl: 'https://binance.test'
    });
}

async function createCurrency(app, data) {
    return request(app)
        .post('/currency')
        .set('Authorization', authHeader())
        .send(data);
}

test('GET /price returns Binance rates for stored ticker', async () => {
    const fetchClient = createFetchClient();
    const app = createTestApp(fetchClient);

    await createCurrency(app, { name: 'Bitcoin', ticker: 'btc' });

    const response = await request(app)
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
                price: '101000.00000000'
            },
            {
                symbol: 'ETHBTC',
                baseAsset: 'ETH',
                quoteAsset: 'BTC',
                price: '0.03100000'
            }
        ]
    });
    expect(fetchClient).toHaveBeenCalledTimes(2);
    expect(fetchClient).toHaveBeenCalledWith(expect.stringContaining('/api/v3/exchangeInfo'));
    expect(fetchClient).toHaveBeenCalledWith(expect.stringContaining('/api/v3/ticker/price'));
});

test('GET /price returns 404 when ticker is not stored', async () => {
    const fetchClient = createFetchClient();
    const app = createTestApp(fetchClient);

    const response = await request(app)
        .get('/price')
        .query({ currency: 'BTC' })
        .set('Authorization', authHeader());

    expect(response.status).toBe(404);
    expect(fetchClient).not.toHaveBeenCalled();
});

test('GET /price returns 400 without currency parameter', async () => {
    const fetchClient = createFetchClient();
    const app = createTestApp(fetchClient);

    const response = await request(app)
        .get('/price')
        .set('Authorization', authHeader());

    expect(response.status).toBe(400);
    expect(fetchClient).not.toHaveBeenCalled();
});

test('GET /price returns 502 when Binance request fails', async () => {
    const fetchClient = jest.fn(async () => createJsonResponse({}, 500));
    const app = createTestApp(fetchClient);

    await createCurrency(app, { name: 'Bitcoin', ticker: 'BTC' });

    const response = await request(app)
        .get('/price')
        .query({ currency: 'BTC' })
        .set('Authorization', authHeader());

    expect(response.status).toBe(502);
});