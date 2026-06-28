import errors = require('../errors/errors');
import type { PriceInput } from '../types/models';
import type {
    CurrencyRepository,
    PriceHistoryRepository,
    PriceRepository
} from '../types/repositories';

const { AppError, ConfigurationError, ExternalServiceError } = errors;

const BINANCE_URL = 'https://api.binance.com';
const BINANCE_TIMEOUT_MS = 3000;
const BINANCE_RETRIES = 2;
const BINANCE_RETRY_DELAY_MS = 100;
const BINANCE_ASSET_PATTERN = /^[A-Z0-9]{1,20}$/;
const BINANCE_SYMBOL_PATTERN = /^[A-Z0-9]{2,40}$/;
const BINANCE_PRICE_PATTERN = /^\d+(\.\d+)?$/;

interface RequestOptions {
    timeoutMs?: number;
    retries?: number;
    retryDelayMs?: number;
}

interface PriceSyncDependencies {
    fetchClient?: typeof fetch;
    binanceBaseUrl?: string;
    binanceTimeoutMs?: number;
    binanceRetries?: number;
    binanceRetryDelayMs?: number;
    priceHistoryRepository?: PriceHistoryRepository;
}

interface BinanceSymbolInfo {
    symbol: string;
    baseAsset: string;
    quoteAsset: string;
}

interface BinanceExchangeInfo {
    symbols: BinanceSymbolInfo[];
}

interface BinanceTickerPrice {
    symbol: string;
    price: string;
}

interface PriceSyncService {
    syncAll(): Promise<{ updated: number }>;
}

async function fetchJson<T>(
    fetchClient: typeof fetch, 
    url: string, 
    options: RequestOptions = {}
): Promise<T> {
    if (typeof fetchClient !== 'function') {
        throw new ConfigurationError('Fetch client is not available');
    }

    const timeoutMs = options.timeoutMs ?? BINANCE_TIMEOUT_MS;
    const retries = options.retries ?? BINANCE_RETRIES;
    const retryDelayMs = options.retryDelayMs ?? BINANCE_RETRY_DELAY_MS;

    for (let attempt = 0; attempt <= retries; attempt += 1) {
        const { signal, cleanup } = createTimeoutSignal(timeoutMs);

        try {
            const response = await fetchClient(url, {
                signal
            });

            if (!response.ok) {
                if (attempt < retries) {
                    await sleep(retryDelayMs);
                    continue;
                }

                throw new ExternalServiceError(`Binance API request failed with status ${response.status}`);
            }

            return await response.json() as T;
        } catch (err) {
            if (err instanceof AppError) {
                throw err;
            }

            if (attempt < retries) {
                await sleep(retryDelayMs);
                continue;
            }

            throw new ExternalServiceError('Binance API request failed');
        } finally {
            cleanup();
        }
    }

    throw new ExternalServiceError('Binance API request failed');
}

function createTimeoutSignal(timeoutMs: number): { signal: AbortSignal; cleanup: () => void } {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    return {
        signal: controller.signal,
        cleanup: () => clearTimeout(timeout)
    };
}

function buildUrl(baseUrl: string, pathname: string, searchParams: Record<string, string> = {}): string {
    const url = new URL(pathname, baseUrl);

    Object.entries(searchParams).forEach(([key, value]) => {
        url.searchParams.set(key, value);
    });

    return url.toString();
}

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function isBinanceAsset(value: unknown): value is string {
    return typeof value === 'string' && BINANCE_ASSET_PATTERN.test(value);
}

function isBinanceSymbol(value: unknown): value is string {
    return typeof value === 'string' && BINANCE_SYMBOL_PATTERN.test(value);
}

function isPositivePriceString(value: unknown): value is string {
    if (typeof value !== 'string' || value.length > 64 || !BINANCE_PRICE_PATTERN.test(value)) {
        return false;
    }

    const numberValue = Number(value);
    return Number.isFinite(numberValue) && numberValue > 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function validateExchangeInfo(data: unknown): BinanceExchangeInfo {
    if (!isRecord(data) || !Array.isArray(data.symbols)) {
        throw new ExternalServiceError('Invalid Binance exchangeInfo response');
    }

    const symbols = data.symbols;

    symbols.forEach((symbolInfo) => {
        if (
            !isRecord(symbolInfo) ||
            !isBinanceSymbol(symbolInfo.symbol) ||
            !isBinanceAsset(symbolInfo.baseAsset) ||
            !isBinanceAsset(symbolInfo.quoteAsset)
        ) {
            throw new ExternalServiceError('Invalid Binance exchangeInfo symbol item');
        }
    });

    return { symbols: symbols as BinanceSymbolInfo[] };
}

function validateTickerPrices(data: unknown): BinanceTickerPrice[] {
    if (!Array.isArray(data)) {
        throw new ExternalServiceError('Invalid Binance ticker price response');
    }

    data.forEach((item) => {
        if (
            !isRecord(item) ||
            !isBinanceSymbol(item.symbol) ||
            !isPositivePriceString(item.price)
        ) {
            throw new ExternalServiceError('Invalid Binance ticker price item');
        }
    });

    return data;
}

function createPriceSyncService(
    currencyRepository: CurrencyRepository,
    priceRepository: PriceRepository,
    dependencies: PriceSyncDependencies = {}
): PriceSyncService {
    const fetchClient = dependencies.fetchClient || global.fetch;
    const binanceBaseUrl = dependencies.binanceBaseUrl || BINANCE_URL;
    const priceHistoryRepository = dependencies.priceHistoryRepository;
    const requestOptions = {
        timeoutMs: dependencies.binanceTimeoutMs,
        retries: dependencies.binanceRetries,
        retryDelayMs: dependencies.binanceRetryDelayMs
    };

    return {
        async syncAll() {
            const currencies = await currencyRepository.findAll();
            const tickers = new Set(currencies.map(item => item.ticker));

            if (tickers.size === 0) {
                await priceRepository.replaceAll([]);
                return { updated: 0 };
            }

            const exchangeInfoUrl = buildUrl(binanceBaseUrl, '/api/v3/exchangeInfo', {
                symbolStatus: 'TRADING',
                showPermissionSets: 'false'
            });
            const tickerPriceUrl = buildUrl(binanceBaseUrl, '/api/v3/ticker/price');

            const [exchangeInfo, prices] = await Promise.all([
                fetchJson<unknown>(fetchClient, exchangeInfoUrl, requestOptions).then(validateExchangeInfo),
                fetchJson<unknown>(fetchClient, tickerPriceUrl, requestOptions).then(validateTickerPrices)
            ]);

            const pricesBySymbol = new Map(prices.map((item) => [item.symbol, item.price]));
            
            const rates = exchangeInfo.symbols
                .filter((symbolInfo) => (tickers.has(symbolInfo.baseAsset) || tickers.has(symbolInfo.quoteAsset)))
                .map((symbolInfo) => ({
                    symbol: symbolInfo.symbol,
                    baseAsset: symbolInfo.baseAsset,
                    quoteAsset: symbolInfo.quoteAsset,
                    price: pricesBySymbol.get(symbolInfo.symbol)
                })).filter((rate): rate is PriceInput => typeof rate.price === 'string');
            
            await priceRepository.replaceAll(rates);
            if (priceHistoryRepository) {
                await priceHistoryRepository.insertMany(rates);
            }

            return { updated: rates.length };
        }
    };
}

export = createPriceSyncService;
