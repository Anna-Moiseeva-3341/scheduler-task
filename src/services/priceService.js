const { NotFoundError, ValidationError } = require('../errors/errors');

function normalizeTicker(value) {
    if (typeof value !== 'string' || value.trim() === '') {
        throw new ValidationError('Currency must be non-empty string', value);
    }

    return value.trim().toUpperCase();
}

function mapPrice(row) {
    return {
        symbol: row.symbol,
        baseAsset: row.base_asset,
        quoteAsset: row.quote_asset,
        price: row.price,
        updatedAt: row.updated_at
    };
}

function createPriceService(currencyRepository, priceRepository) {
    if (!priceRepository) {
        throw new Error('priceRepository dependency is required');
    }

    return {
        async findPricesByCurrency(currency) {
            const ticker = normalizeTicker(currency);
            const storedCurrency = await currencyRepository.findByTicker(ticker);

            if (!storedCurrency) {
                throw new NotFoundError('Currency item not found', ticker);
            }

            const prices = await priceRepository.findByAsset(ticker);

            return {
                currency: storedCurrency,
                rates: prices.map(mapPrice)
            };
        }
    };
}

module.exports = createPriceService;