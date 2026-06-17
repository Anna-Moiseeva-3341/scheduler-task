const { ConflictError, DatabaseError } = require('../errors/errors');

function mapDatabaseError(err) {
    if (
        err.code === 'SQLITE_CONSTRAINT' && err.message.includes('currencies.ticker')
    ) {
        return new ConflictError('Currency ticker already exists', ['ticker']);
    }

    if (
        err.code === 'SQLITE_CONSTRAINT' && err.message.includes('FOREIGN KEY')
    ) {
        return new ConflictError('Currency is used by address items', ['id']);
    }

    return new DatabaseError('Currency database operation failed');
}

function createCurrencyRepository(db) {
    return {
        findAll() {
            return db.transaction((tx) => {
                return tx.all('SELECT id, name, ticker FROM currencies ORDER BY id');
            }, { mode: 'DEFERRED' });
        },

        findById(id) {
            return db.transaction((tx) => {
                return tx.get('SELECT id, name, ticker FROM currencies WHERE id = ?', [id]);
            }, { mode: 'DEFERRED' });
        },

        findByTicker(ticker) {
            return db.transaction((tx) => {
                return tx.get('SELECT id, name, ticker FROM currencies WHERE ticker = ?', [ticker]);
            }, { mode: 'DEFERRED' });
        },

        async create(data) {
            try {
                return await db.transaction((tx) => {
                    return tx.get('INSERT INTO currencies (name, ticker) VALUES (?, ?) RETURNING id, name, ticker',
                        [data.name, data.ticker]
                    );
                });
            } catch (err) {
                throw mapDatabaseError(err);
            }
        },

        async update(id, data) {
            try {
                return await db.transaction((tx) => {
                    return tx.get('UPDATE currencies SET name = ?, ticker = ? WHERE id = ? RETURNING id, name, ticker',
                        [data.name, data.ticker, id]
                    );
                });
            } catch (err) {
                throw mapDatabaseError(err);
            }
        },

        async remove(id) {
            try {
                const item = await db.transaction((tx) => {
                    return tx.get('DELETE FROM currencies WHERE id = ? RETURNING id', [id]);
                });

                return Boolean(item);
            } catch (err) {
                throw mapDatabaseError(err);
            }
        }
    };
}

module.exports = createCurrencyRepository;
