const { AppError, NotFoundError, ValidationError, ExternalServiceError, ConfigurationError } = require('../errors/errors');
const BINANCE_URL = 'https://api.binance.com';
const BINANCE_TIMEOUT_MS = 3000;
const BINANCE_RETRIES = 2;
const BINANCE_RETRY_DELAY_MS = 100;

function normalizeTicker(value) {
    if (typeof value !== 'string' || value.trim() === '') {
        throw new ValidationError('Currency must be non-empty string', value);
    }

    return value.trim().toUpperCase();
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function isNonEmptyString(value) {
    return typeof value === 'string' && value.trim() !== '';
}

function validateExchangeInfo(data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.symbols)) {
        throw new ExternalServiceError('Invalid Binance exchangeInfo response');
    }

    data.symbols.forEach((symbolInfo) => {
        if (
            !symbolInfo ||
            typeof symbolInfo !== 'object' ||
            !isNonEmptyString(symbolInfo.symbol) ||
            !isNonEmptyString(symbolInfo.baseAsset) ||
            !isNonEmptyString(symbolInfo.quoteAsset)
        ) {
            throw new ExternalServiceError('Invalid Binance exchangeInfo symbol item');
        }
    });

    return data;
}

function validateTickerPrices(data) {
    if (!Array.isArray(data)) {
        throw new ExternalServiceError('Invalid Binance ticker price response');
    }

    data.forEach((item) => {
        if (
            !item ||
            typeof item !== 'object' ||
            !isNonEmptyString(item.symbol) ||
            !isNonEmptyString(item.price)
        ) {
            throw new ExternalServiceError('Invalid Binance ticker price item');
        }
    });

    return data;
}

async function fetchJson(fetchClient, url, options = {}) {
    if (typeof fetchClient !== 'function') {
        throw new ConfigurationError('Fetch client is not available');
    }

    const timeoutMs = options.timeoutMs ?? BINANCE_TIMEOUT_MS;
    const retries = options.retries ?? BINANCE_RETRIES;
    const retryDelayMs = options.retryDelayMs ?? BINANCE_RETRY_DELAY_MS;

    for (let attempt = 0; attempt <= retries; attempt += 1) {
        try {
            const response = await fetchClient(url, {
                signal: AbortSignal.timeout(timeoutMs)
            });

            if (!response.ok) {
                if (attempt < retries) {
                    await sleep(retryDelayMs);
                    continue;
                }

                throw new ExternalServiceError(`Binance API request failed with status ${response.status}`);
            }

            return await response.json();
        } catch (err) {
            if (err instanceof AppError) {
                throw err;
            }

            if (attempt < retries) {
                await sleep(retryDelayMs);
                continue;
            }

            throw new ExternalServiceError('Binance API request failed');
        }
    }

    throw new ExternalServiceError('Binance API request failed');
}

function buildUrl(baseUrl, pathname, searchParams = {}) {
    const url = new URL(pathname, baseUrl);

    Object.entries(searchParams).forEach(([key, value]) => {
        url.searchParams.set(key, value);
    });

    return url.toString();
}

function mapPricesBySymbol(prices) {
    return new Map(prices.map((item) => [item.symbol, item.price]));
}

function createCurrencyService(currencyRepository, dependencies = {}) {
    const fetchClient = dependencies.fetchClient || global.fetch;
    const binanceBaseUrl = dependencies.binanceBaseUrl || BINANCE_URL;
    const requestOptions = {
        timeoutMs: dependencies.binanceTimeoutMs,
        retries: dependencies.binanceRetries,
        retryDelayMs: dependencies.binanceRetryDelayMs
    };

    return {
        async findPricesByCurrency(currency) {
            const ticker = normalizeTicker(currency);
            const storedCurrency = await currencyRepository.findByTicker(ticker);

            if (!storedCurrency) {
                throw new NotFoundError('Currency item not found', ticker);
            }

            const exchangeInfoUrl = buildUrl(binanceBaseUrl, '/api/v3/exchangeInfo', {
                symbolStatus: 'TRADING',
                showPermissionSets: 'false'
            });
            const tickerPriceUrl = buildUrl(binanceBaseUrl, '/api/v3/ticker/price');

            const [exchangeInfo, prices] = await Promise.all([
                fetchJson(fetchClient, exchangeInfoUrl, requestOptions).then(validateExchangeInfo),
                fetchJson(fetchClient, tickerPriceUrl, requestOptions).then(validateTickerPrices)
            ]);

            const pricesBySymbol = mapPricesBySymbol(prices);
            const rates = exchangeInfo.symbols
                .filter((symbolInfo) => (
                    symbolInfo.baseAsset === ticker || symbolInfo.quoteAsset === ticker
                ))
                .map((symbolInfo) => ({
                    symbol: symbolInfo.symbol,
                    baseAsset: symbolInfo.baseAsset,
                    quoteAsset: symbolInfo.quoteAsset,
                    price: pricesBySymbol.get(symbolInfo.symbol)
                }))
                .filter((rate) => rate.price);

            return {
                currency: storedCurrency,
                rates
            };
        }
    };
}

module.exports = createCurrencyService;