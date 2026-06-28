import errors = require('../errors/errors');
import type { Database } from '../types/database';
import type { PriceRow, PriceInput } from '../types/models';

const { DatabaseError } = errors;

interface PriceRepository {
    findAll(): Promise<PriceRow[]>;
    findBySymbol(symbol: string): Promise<PriceRow | null>;
    findByAsset(asset: string): Promise<PriceRow[]>;
    upsert(items: PriceInput[]): Promise<void>;
    replaceAll(items: PriceInput[]): Promise<void>;
}

function createPriceRepository(db: Database): PriceRepository {
    return {
        findAll() {
            return db.transaction((tx) => {
                return tx.all<PriceRow>('SELECT symbol, base_asset, quote_asset, price, updated_at FROM prices ORDER BY symbol');
            }, { mode: 'DEFERRED' });
        },

        findBySymbol(symbol: string) {
            return db.transaction((tx) => {
                return tx.get<PriceRow>('SELECT symbol, base_asset, quote_asset, price, updated_at FROM prices WHERE symbol = ?',
                    [symbol]
                );
            }, { mode: 'DEFERRED' });
        },

        findByAsset(asset: string) {
            return db.transaction((tx) => {
                return tx.all<PriceRow>('SELECT symbol, base_asset, quote_asset, price, updated_at FROM prices WHERE base_asset = ? OR quote_asset = ? ORDER BY symbol',
                    [asset, asset]
                );
            }, { mode: 'DEFERRED' });
        },

        async upsert(items: PriceInput[]): Promise<void> {
            const updatedAt = new Date().toISOString();

            try {
                await db.transaction(async (tx) => {
                    for (const item of items) {
                        await tx.run(`
                            INSERT INTO prices (symbol, base_asset, quote_asset, price, updated_at)
                            VALUES (?, ?, ?, ?, ?)
                            ON CONFLICT (symbol) DO UPDATE SET
                            base_asset = excluded.base_asset, quote_asset = excluded.quote_asset, price = excluded.price, updated_at = excluded.updated_at
                            `, [item.symbol, item.baseAsset, item.quoteAsset, item.price, updatedAt]
                        );
                    }
                });
            } catch {
                throw new DatabaseError('Price database operation failed');
            }
        },

        async replaceAll(items: PriceInput[]): Promise<void> {
            const updatedAt = new Date().toISOString();

            try {
                await db.transaction(async (tx) => {
                    await tx.run('DELETE FROM prices');

                    for (const item of items) {
                        await tx.run('INSERT INTO prices (symbol, base_asset, quote_asset, price, updated_at) VALUES (?, ?, ?, ?, ?)',
                            [item.symbol, item.baseAsset, item.quoteAsset, item.price, updatedAt]
                        );
                    }
                });
            } catch {
                throw new DatabaseError('Price database operation failed');
            }
        }
    };
}

export = createPriceRepository;