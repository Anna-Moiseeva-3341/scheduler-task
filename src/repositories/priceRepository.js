const { DatabaseError } = require('../errors/errors');

function createPriceRepository(db) {
    return {
        findAll() {
            return db.transaction((tx) => {
                return tx.all('SELECT symbol, base_asset, quote_asset, price, updated_at FROM prices ORDER BY symbol');
            }, { mode: 'DEFERRED' });
        },

        findBySymbol(symbol) {
            return db.transaction((tx) => {
                return tx.get('SELECT symbol, base_asset, quote_asset, price, updated_at FROM prices WHERE symbol = ?',
                    [symbol]
                );
            }, { mode: 'DEFERRED' });
        },

        findByAsset(asset) {
            return db.transaction((tx) => {
                return tx.all('SELECT symbol, base_asset, quote_asset, price, updated_at FROM prices WHERE base_asset = ? OR quote_asset = ? ORDER BY symbol',
                    [asset, asset]
                );
            }, { mode: 'DEFERRED' });
        },

        async upsert(items) {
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
            } catch (err) {
                throw new DatabaseError(err);
            }
        },

        async replaceAll(items) {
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
            } catch (err) {
                throw new DatabaseError(err);
            }
        }
    };
}

module.exports = createPriceRepository;