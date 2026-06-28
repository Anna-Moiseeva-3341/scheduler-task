import errors = require('../errors/errors');
import type { Database } from '../types/database';
import type { PriceHistory, PriceHistoryQuery, PriceInput } from '../types/models';

const { DatabaseError } = errors;

interface PriceHistoryRow {
    symbol: string;
    base_asset: string;
    quote_asset: string;
    price: string;
    fetched_at: string;
}

function mapPriceHistory(row: PriceHistoryRow): PriceHistory {
    return {
        symbol: row.symbol,
        baseAsset: row.base_asset,
        quoteAsset: row.quote_asset,
        price: row.price,
        fetchedAt: row.fetched_at
    };
}

interface PriceHistoryRepository {
    insertMany(items: PriceInput[]): Promise<void>;
    findByCurrency(query: PriceHistoryQuery): Promise<PriceHistory[]>;
}

function createPriceHistoryRepository(db: Database): PriceHistoryRepository {
    return {
        async insertMany(items: PriceInput[]): Promise<void> {
            if (items.length === 0) {
                return;
            }

            const fetchedAt = new Date().toISOString();

            try {
                await db.transaction(async (tx) => {
                    for (const item of items) {
                        await tx.run(`
                            INSERT INTO price_history (symbol, base_asset, quote_asset, price, fetched_at)
                            VALUES (?, ?, ?, ?, ?)
                        `, [item.symbol, item.baseAsset, item.quoteAsset, item.price, fetchedAt]);
                    }
                });
            } catch (err) {
                throw new DatabaseError('Price history database operation failed');
            }
        },

        findByCurrency({ currency, quote = null, from = null, to = null, limit }: PriceHistoryQuery) {
            const conditions = ['(base_asset = ? OR quote_asset = ?)'];
            const params: Array<string | number> = [currency, currency];

            if (quote) {
                conditions.push('quote_asset = ?');
                params.push(quote);
            }

            if (from) {
                conditions.push('fetched_at >= ?');
                params.push(from);
            }

            if (to) {
                conditions.push('fetched_at <= ?');
                params.push(to);
            }

            params.push(limit);

            return db.transaction(async (tx) => {
                const rows = await tx.all<PriceHistoryRow>(`
                    SELECT symbol, base_asset, quote_asset, price, fetched_at
                    FROM price_history
                    WHERE ${conditions.join(' AND ')}
                    ORDER BY fetched_at DESC, symbol ASC
                    LIMIT ?
                `, params);

                return rows.map(mapPriceHistory);
            }, { mode: 'DEFERRED' });
        }
    };
}

export = createPriceHistoryRepository;