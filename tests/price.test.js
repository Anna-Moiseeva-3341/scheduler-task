const request = require('supertest');
const jwt = require('jsonwebtoken');

const jwtKey = 'test-key';

const createTestAppContext = require('./helpers/createTestApp');
let context;

afterEach(async () => {
    if (context) {
        await context.close();
        context = null;
    }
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

async function createCurrency(app, data) {
    return request(app)
        .post('/currency')
        .set('Authorization', authHeader())
        .send(data);
}

test('GET /price returns Binance rates for stored ticker', async () => {
    const fetchClient = createFetchClient();
    context = await createTestApp(fetchClient);
    await createCurrency(context.app, { name: 'Bitcoin', ticker: 'btc' });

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
    expect(fetchClient).toHaveBeenCalledWith(
        expect.stringContaining('/api/v3/exchangeInfo'),
        expect.objectContaining({ signal: expect.any(Object) })
    );
    expect(fetchClient).toHaveBeenCalledWith(
        expect.stringContaining('/api/v3/ticker/price'),
        expect.objectContaining({ signal: expect.any(Object) })
    );
});

test('GET /price returns 404 when ticker is not stored', async () => {
    const fetchClient = createFetchClient();

    context = await createTestApp(fetchClient);

    const response = await request(context.app)
        .get('/price')
        .query({ currency: 'BTC' })
        .set('Authorization', authHeader());

    expect(response.status).toBe(404);
    expect(fetchClient).not.toHaveBeenCalled();
});

test('GET /price returns 400 without currency parameter', async () => {
    const fetchClient = createFetchClient();

    context = await createTestApp(fetchClient);
    await createCurrency(context.app, { name: 'Bitcoin', ticker: 'btc' });

    const response = await request(context.app)
        .get('/price')
        .set('Authorization', authHeader());

    expect(response.status).toBe(400);
    expect(fetchClient).not.toHaveBeenCalled();
});

test('GET /price returns 502 when Binance request fails', async () => {
    const fetchClient = jest.fn(async () => createJsonResponse({}, 500));

    context = await createTestApp(fetchClient);
    await createCurrency(context.app, { name: 'Bitcoin', ticker: 'btc' });

    const response = await request(context.app)
        .get('/price')
        .query({ currency: 'BTC' })
        .set('Authorization', authHeader());

    expect(response.status).toBe(502);
});

test('GET /price returns 502 when Binance request times out', async () => {
    const fetchClient = jest.fn((url, options) => new Promise((resolve, reject) => {
        options.signal.addEventListener('abort', () => {
            reject(new Error(`Aborted request: ${url}`));
        });
    }));

    context = await createTestApp(fetchClient, {
        binanceTimeoutMs: 1,
        binanceRetries: 0
    });
    await createCurrency(context.app, { name: 'Bitcoin', ticker: 'btc' });

    const response = await request(context.app)
        .get('/price')
        .query({ currency: 'BTC' })
        .set('Authorization', authHeader());

    expect(response.status).toBe(502);
    expect(fetchClient).toHaveBeenCalledWith(
        expect.stringContaining('/api/v3/exchangeInfo'),
        expect.objectContaining({ signal: expect.any(Object) })
    );
});

test('GET /price retries retryable Binance request failure', async () => {
    let exchangeInfoCalls = 0;
    const fetchClient = jest.fn(async (url) => {
        if (url.includes('/api/v3/exchangeInfo')) {
            exchangeInfoCalls += 1;

            if (exchangeInfoCalls === 1) {
                return createJsonResponse({}, 503);
            }

            return createJsonResponse({
                symbols: [
                    {
                        symbol: 'BTCUSDT',
                        baseAsset: 'BTC',
                        quoteAsset: 'USDT'
                    }
                ]
            });
        }

        if (url.includes('/api/v3/ticker/price')) {
            return createJsonResponse([
                { symbol: 'BTCUSDT', price: '101000.00000000' }
            ]);
        }

        throw new Error(`Unexpected url: ${url}`);
    });

    context = await createTestApp(fetchClient);
    await createCurrency(context.app, { name: 'Bitcoin', ticker: 'btc' });

    const response = await request(context.app)
        .get('/price')
        .query({ currency: 'BTC' })
        .set('Authorization', authHeader());

    expect(response.status).toBe(200);
    expect(response.body.rates).toEqual([
        {
            symbol: 'BTCUSDT',
            baseAsset: 'BTC',
            quoteAsset: 'USDT',
            price: '101000.00000000'
        }
    ]);
    expect(exchangeInfoCalls).toBe(2);
});

test('GET /price returns 502 for invalid Binance exchangeInfo response', async () => {
    const fetchClient = jest.fn(async (url) => {
        if (url.includes('/api/v3/exchangeInfo')) {
            return createJsonResponse({
                symbols: [
                    {
                        symbol: 'BTCUSDT',
                        baseAsset: 'BTC'
                    }
                ]
            });
        }

        if (url.includes('/api/v3/ticker/price')) {
            return createJsonResponse([
                { symbol: 'BTCUSDT', price: '101000.00000000' }
            ]);
        }

        throw new Error(`Unexpected url: ${url}`);
    });

    context = await createTestApp(fetchClient);
    await createCurrency(context.app, { name: 'Bitcoin', ticker: 'btc' });

    const response = await request(context.app)
        .get('/price')
        .query({ currency: 'BTC' })
        .set('Authorization', authHeader());

    expect(response.status).toBe(502);
    expect(response.body.error.message).toBe('Invalid Binance exchangeInfo symbol item');
});

test('GET /price returns 502 for invalid Binance ticker price response', async () => {
    const fetchClient = jest.fn(async (url) => {
        if (url.includes('/api/v3/exchangeInfo')) {
            return createJsonResponse({
                symbols: [
                    {
                        symbol: 'BTCUSDT',
                        baseAsset: 'BTC',
                        quoteAsset: 'USDT'
                    }
                ]
            });
        }

        if (url.includes('/api/v3/ticker/price')) {
            return createJsonResponse({
                symbol: 'BTCUSDT',
                price: '101000.00000000'
            });
        }

        throw new Error(`Unexpected url: ${url}`);
    });

    context = await createTestApp(fetchClient);
    await createCurrency(context.app, { name: 'Bitcoin', ticker: 'btc' });

    const response = await request(context.app)
        .get('/price')
        .query({ currency: 'BTC' })
        .set('Authorization', authHeader());

    expect(response.status).toBe(502);
    expect(response.body.error.message).toBe('Invalid Binance ticker price response');
});
