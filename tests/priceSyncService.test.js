const createPriceSyncService = require('../src/services/priceSyncService');
const { ExternalServiceError } = require('../src/errors/errors');

function okJson(data) {
    return {
        ok: true,
        json: jest.fn().mockResolvedValue(data)
    };
}

function createService({ currencies = [], fetchClient } = {}) {
    const currencyRepository = {
        findAll: jest.fn().mockResolvedValue(currencies)
    };

    const priceRepository = {
        replaceAll: jest.fn().mockResolvedValue()
    };

    const priceHistoryRepository = {
        insertMany: jest.fn().mockResolvedValue()
    };

    const service = createPriceSyncService(currencyRepository, priceRepository, {
        fetchClient,
        binanceBaseUrl: 'https://binance.test',
        binanceRetries: 0,
        binanceRetryDelayMs: 0,
        binanceTimeoutMs: 1000,
        priceHistoryRepository
    });

    return { service, currencyRepository, priceRepository, priceHistoryRepository };
}

test('syncAll clears prices when there are no stored currencies', async () => {
    const fetchClient = jest.fn();
    const { service, priceRepository, priceHistoryRepository } = createService({ fetchClient });

    const result = await service.syncAll();

    expect(result).toEqual({ updated: 0 });
    expect(priceRepository.replaceAll).toHaveBeenCalledWith([]);
    expect(priceHistoryRepository.insertMany).not.toHaveBeenCalled();
});

test('syncAll stores Binance rates matching stored tickers', async () => {
    const fetchClient = jest.fn((url) => {
        if (url.includes('/api/v3/exchangeInfo')) {
            return Promise.resolve(okJson({
                symbols: [
                    { symbol: 'BTCUSDT', baseAsset: 'BTC', quoteAsset: 'USDT' },
                    { symbol: 'ETHBTC', baseAsset: 'ETH', quoteAsset: 'BTC' },
                    { symbol: 'ETHUSDT', baseAsset: 'ETH', quoteAsset: 'USDT' },
                    { symbol: 'BNBBTC', baseAsset: 'BNB', quoteAsset: 'BTC' }
                ]
            }));
        }

        return Promise.resolve(okJson([
            { symbol: 'BTCUSDT', price: '1010.10000000' },
            { symbol: 'ETHBTC', price: '0.90900000' },
            { symbol: 'ETHUSDT', price: '200.20000000' }
        ]));
    });

    const { service, priceRepository, priceHistoryRepository } = createService({
        currencies: [{ id: 1, name: 'Bitcoin', ticker: 'BTC' }],
        fetchClient
    });

    const result = await service.syncAll();
    
    expect(result).toEqual({ updated: 2 });
    expect(priceRepository.replaceAll).toHaveBeenCalledWith([
        {
            symbol: 'BTCUSDT',
            baseAsset: 'BTC',
            quoteAsset: 'USDT',
            price: '1010.10000000'
        },
        {
            symbol: 'ETHBTC',
            baseAsset: 'ETH',
            quoteAsset: 'BTC',
            price: '0.90900000'
        }
    ]);
});

test('syncAll throws ExternalServiceError for invalid exchangeInfo response', async () => {
    const fetchClient = jest.fn((url) => {
        if (url.includes('/api/v3/exchangeInfo')) {
            return Promise.resolve(okJson({ symbols: null }));
        }

        return Promise.resolve(okJson([]));
    });

    const { service, priceRepository, priceHistoryRepository } = createService({
        currencies: [{ id: 1, name: 'Bitcoin', ticker: 'BTC' }],
        fetchClient
    });

    await expect(service.syncAll()).rejects.toBeInstanceOf(ExternalServiceError);
    expect(priceRepository.replaceAll).not.toHaveBeenCalled();
    expect(priceHistoryRepository.insertMany).not.toHaveBeenCalled();
});

test('syncAll throws ExternalServiceError when ticker price response is invalid', async () => {
    const fetchClient = jest.fn((url) => {
        if (url.includes('/exchangeInfo')) {
            return Promise.resolve(okJson({
                symbols: [{ symbol: 'BTCUSDT', baseAsset: 'BTC', quoteAsset: 'USDT' }]
            }));
        }

        return Promise.resolve(okJson({ invalid: true }));
    });

    const { service, priceRepository, priceHistoryRepository } = createService({
        currencies: [{ id: 1, name: 'Bitcoin', ticker: 'BTC' }],
        fetchClient
    });

    await expect(service.syncAll()).rejects.toBeInstanceOf(ExternalServiceError);
    expect(priceRepository.replaceAll).not.toHaveBeenCalled();
    expect(priceHistoryRepository.insertMany).not.toHaveBeenCalled();
});

test('syncAll throws ExternalServiceError when Binance asset format is invalid', async () => {
    const fetchClient = jest.fn((url) => {
        if (url.includes('/exchangeInfo')) {
            return Promise.resolve(okJson({
                symbols: [{ symbol: 'BTCUSDT', baseAsset: 'btc', quoteAsset: 'USDT' }]
            }));
        }

        return Promise.resolve(okJson([
            { symbol: 'BTCUSDT', price: '1010.10000000' }
        ]));
    });

    const { service, priceRepository, priceHistoryRepository } = createService({
        currencies: [{ id: 1, name: 'Bitcoin', ticker: 'BTC' }],
        fetchClient
    });

    await expect(service.syncAll()).rejects.toBeInstanceOf(ExternalServiceError);
    expect(priceRepository.replaceAll).not.toHaveBeenCalled();
    expect(priceHistoryRepository.insertMany).not.toHaveBeenCalled();
});

test('syncAll throws ExternalServiceError when Binance price is not positive decimal string', async () => {
    const fetchClient = jest.fn((url) => {
        if (url.includes('/exchangeInfo')) {
            return Promise.resolve(okJson({
                symbols: [{ symbol: 'BTCUSDT', baseAsset: 'BTC', quoteAsset: 'USDT' }]
            }));
        }

        return Promise.resolve(okJson([
            { symbol: 'BTCUSDT', price: '0.00000000' }
        ]));
    });

    const { service, priceRepository, priceHistoryRepository } = createService({
        currencies: [{ id: 1, name: 'Bitcoin', ticker: 'BTC' }],
        fetchClient
    });

    await expect(service.syncAll()).rejects.toBeInstanceOf(ExternalServiceError);
    expect(priceRepository.replaceAll).not.toHaveBeenCalled();
    expect(priceHistoryRepository.insertMany).not.toHaveBeenCalled();
});
