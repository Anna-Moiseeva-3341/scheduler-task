const { NotFoundError } = require('../errors/errors');
const { normalizeTicker } = require('../validation/common');

function mapPrice(row) {
    return {
        symbol: row.symbol,
        baseAsset: row.base_asset,
        quoteAsset: row.quote_asset,
        price: row.price,
        updatedAt: row.updated_at
    };
}

function createPriceService(currencyRepository, priceRepository, priceHistoryRepository) {
    if (!priceRepository) {
        throw new Error('priceRepository dependency is required');
    }

    if (!priceHistoryRepository) {
        throw new Error('priceHistoryRepository dependency is required');
    }

    return {
        async findPricesByCurrency(currency) {
            const ticker = normalizeTicker(currency, 'currency');
            const storedCurrency = await currencyRepository.findByTicker(ticker);

            if (!storedCurrency) {
                throw new NotFoundError('Currency item not found', ticker);
            }

            const prices = await priceRepository.findByAsset(ticker);

            return {
                currency: storedCurrency,
                rates: prices.map(mapPrice)
            };
        },

        async findPriceHistoryByCurrency(query) {
            const ticker = normalizeTicker(query.currency, 'currency');
            const storedCurrency = await currencyRepository.findByTicker(ticker);

            if (!storedCurrency) {
                throw new NotFoundError('Currency item not found', ticker);
            }

            const prices = await priceHistoryRepository.findByCurrency({
                ...query,
                currency: ticker,
                quote: query.quote ? normalizeTicker(query.quote, 'quote') : null
            });

            return {
                currency: storedCurrency,
                rates: prices
            };
        }
    };
}

module.exports = createPriceService;
