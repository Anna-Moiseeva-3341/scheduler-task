import errors = require('../errors/errors');
import validation = require('../validation/common');
import type { PriceHistoryQuery, PriceRow, Currency } from '../types/models';
import type {
    CurrencyRepository,
    PriceRepository,
    PriceHistoryRepository
} from '../types/repositories';

const { NotFoundError } = errors;
const { normalizeTicker } = validation;

interface Price {
    symbol: string;
    baseAsset: string;
    quoteAsset: string;
    price: string;
    updatedAt: string;
}

function mapPrice(row: PriceRow): Price {
    return {
        symbol: row.symbol,
        baseAsset: row.base_asset,
        quoteAsset: row.quote_asset,
        price: row.price,
        updatedAt: row.updated_at
    };
}

function createPriceService(
    currencyRepository: CurrencyRepository, 
    priceRepository: PriceRepository, 
    priceHistoryRepository: PriceHistoryRepository
) {
    if (!priceRepository) {
        throw new Error('priceRepository dependency is required');
    }

    if (!priceHistoryRepository) {
        throw new Error('priceHistoryRepository dependency is required');
    }

    return {
        async findPricesByCurrency(currency: unknown): Promise<{ currency: Currency; rates: Price[] }> {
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

        async findPriceHistoryByCurrency(query: PriceHistoryQuery) {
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

export = createPriceService;