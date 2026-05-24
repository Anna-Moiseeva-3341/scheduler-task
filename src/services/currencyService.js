const { AppError, NotFoundError, ValidationError } = require('../errors/errors');
const BINANCE_URL = 'https://api.binance.com';

function normalizeTicker(value) {
    if (typeof value !== 'string' || value.trim() === '') {
        throw new ValidationError('Currency must be non-empty string', value);
    }

    return value.trim().toUpperCase();
}

async function fetchJson(fetchClient, url) {
    if (typeof fetchClient !== 'function') {
        throw new AppError('Fetch client is not available');
    }

    try {
        const response = await fetchClient(url);

        if (!response.ok) {
            throw new AppError(`Binance API request failed with status ${response.status}`, 502);
        }

        return response.json();
    } catch (err) {
        if (err instanceof AppError) {
            throw err;
        }

        throw new AppError('Binance API request failed', 502);
    }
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

function createCurrencyService(currencyStore, dependencies = {}) {
    const fetchClient = dependencies.fetchClient || global.fetch;
    const binanceBaseUrl = dependencies.binanceBaseUrl || BINANCE_URL;

    return {
        async findPricesByCurrency(currency) {
            const ticker = normalizeTicker(currency);
            const storedCurrency = currencyStore.findByTicker(ticker);

            if (!storedCurrency) {
                throw new NotFoundError('Currency item not found', ticker);
            }

            const exchangeInfoUrl = buildUrl(binanceBaseUrl, '/api/v3/exchangeInfo', {
                symbolStatus: 'TRADING',
                showPermissionSets: 'false'
            });
            const tickerPriceUrl = buildUrl(binanceBaseUrl, '/api/v3/ticker/price');

            const [exchangeInfo, prices] = await Promise.all([
                fetchJson(fetchClient, exchangeInfoUrl),
                fetchJson(fetchClient, tickerPriceUrl)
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