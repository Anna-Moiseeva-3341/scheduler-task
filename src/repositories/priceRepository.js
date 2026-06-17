const { DatabaseError } = require('../errors/errors');

function createPriceRepository(db) {
    return {
        findAll() {
            return db.all('SELECT symbol, base_asset, quote_asset, price, updated_at FROM prices ORDER BY symbol');
        },

        findBySymbol(symbol) {
            return db.get('SELECT symbol, base_asset, quote_asset, price, updated_at FROM prices WHERE symbol = ?',
                [symbol]
            );
        },

        findByAsset(asset) {
            return db.all('SELECT symbol, base_asset, quote_asset, price, updated_at FROM prices WHERE base_asset = ? OR quote_asset = ? ORDER BY symbol',
                [asset, asset]
            );
        },

        async upsert(items) {
            const updatedAt = new Date().toISOString();

            await db.exec('BEGIN IMMEDIATE TRANSACTION');

            try {
                for (const item of items) {
                    await db.run(`
                        INSERT INTO prices (symbol, base_asset, quote_asset, price, updated_at)
                        VALUES (?, ?, ?, ?, ?)
                        ON CONFLICT (symbol) DO UPDATE SET
                        base_asset = excluded.base_asset, quote_asset = excluded.quote_asset, price = excluded.price, updated_at = excluded.updated_at
                        `, [item.symbol, item.baseAsset, item.quoteAsset, item.price, updatedAt]
                    );
                }

                await db.exec('COMMIT');
            } catch (err) {
                await db.exec('ROLLBACK');
                throw new DatabaseError(err);
            }
        },

        async replaceAll(items) {
            const updatedAt = new Date().toISOString();

            await db.exec('BEGIN IMMEDIATE TRANSACTION');

            try {
                await db.run('DELETE FROM prices');

                for (const item of items) {
                    await db.run('INSERT INTO prices (symbol, base_asset, quote_asset, price, updated_at) VALUES (?, ?, ?, ?, ?)',
                        [item.symbol, item.baseAsset, item.quoteAsset, item.price, updatedAt]
                    );
                }

                await db.exec('COMMIT');
            } catch (err) {
                await db.exec('ROLLBACK');
                throw new DatabaseError(err);
            }
        }
    };
}

module.exports = createPriceRepository;