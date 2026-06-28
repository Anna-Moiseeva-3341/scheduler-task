import createPriceSyncService from '../src/services/priceSyncService';
import errors from '../src/errors/errors';
import type { Currency, PriceHistory, PriceHistoryQuery, PriceInput, PriceRow } from '../src/types/models';
import type { CurrencyRepository, PriceHistoryRepository, PriceRepository } from '../src/types/repositories';

const { ExternalServiceError } = errors;

type MockFetch = jest.Mock<Promise<Response>, Parameters<typeof fetch>>;

interface CreateServiceOptions {
    currencies?: Currency[];
    fetchClient?: MockFetch;
}

function okJson(data: unknown): Response {
    return {
        ok: true,
        json: jest.fn<Promise<unknown>, []>().mockResolvedValue(data)
    } as unknown as Response;
}

function createFetchClient(handler?: (url: string) => Promise<Response>): MockFetch {
    return jest.fn<Promise<Response>, Parameters<typeof fetch>>((input) => {
        const url = String(input);
        return handler ? handler(url) : Promise.resolve(okJson([]));
    });
}

function createService({ currencies = [], fetchClient = createFetchClient() }: CreateServiceOptions = {}) {
    const currencyRepository: jest.Mocked<CurrencyRepository> = {
        findAll: jest.fn<Promise<Currency[]>, []>().mockResolvedValue(currencies),
        findById: jest.fn<Promise<Currency | null>, [number]>(),
        findByTicker: jest.fn<Promise<Currency | null>, [string]>(),
        create: jest.fn(),
        update: jest.fn(),
        remove: jest.fn()
    };

    const priceRepository: jest.Mocked<PriceRepository> = {
        findAll: jest.fn<Promise<PriceRow[]>, []>(),
        findBySymbol: jest.fn<Promise<PriceRow | null>, [string]>(),
        findByAsset: jest.fn<Promise<PriceRow[]>, [string]>(),
        upsert: jest.fn<Promise<void>, [PriceInput[]]>(),
        replaceAll: jest.fn<Promise<void>, [PriceInput[]]>().mockResolvedValue(undefined)
    };

    const priceHistoryRepository: jest.Mocked<PriceHistoryRepository> = {
        insertMany: jest.fn<Promise<void>, [PriceInput[]]>().mockResolvedValue(undefined),
        findByCurrency: jest.fn<Promise<PriceHistory[]>, [PriceHistoryQuery]>()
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
    const fetchClient = createFetchClient();
    const { service, priceRepository, priceHistoryRepository } = createService({ fetchClient });

    const result = await service.syncAll();

    expect(result).toEqual({ updated: 0 });
    expect(priceRepository.replaceAll).toHaveBeenCalledWith([]);
    expect(priceHistoryRepository.insertMany).not.toHaveBeenCalled();
});

test('syncAll stores Binance rates matching stored tickers', async () => {
    const fetchClient = createFetchClient((url) => {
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

    const { service, priceRepository } = createService({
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
    const fetchClient = createFetchClient((url) => {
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
    const fetchClient = createFetchClient((url) => {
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
    const fetchClient = createFetchClient((url) => {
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
    const fetchClient = createFetchClient((url) => {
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