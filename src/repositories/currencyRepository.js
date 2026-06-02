const { ConflictError, DatabaseError } = require('../errors/errors');

function mapDatabaseError(err) {
    if (
        err.code === 'SQLITE_CONSTRAINT' && err.message.includes('currencies.ticker')
    ) {
        return new ConflictError('Currency ticker already exists', ['ticker']);
    }

    return new DatabaseError('Currency database operation failed');
}

function createCurrencyRepository(db) {
    return {
        findAll() {
            return db.all('SELECT id, name, ticker FROM currencies ORDER BY id');
        },

        findById(id) {
            return db.get('SELECT id, name, ticker FROM currencies WHERE id = ?', [id]);
        },

        findByTicker(ticker) {
            return db.get('SELECT id, name, ticker FROM currencies WHERE ticker = ?', [ticker]);
        },

        async create(data) {
            try {
                return await db.get('INSERT INTO currencies (name, ticker) VALUES (?, ?) RETURNING id, name, ticker', 
                    [data.name, data.ticker]
                );
            } catch (err) {
                throw mapDatabaseError(err);
            }
        },

        async update(id, data) {
            try {
                return await db.get('UPDATE currencies set name = ?, ticker = ? WHERE id = ? RETURNING id, name, ticker',
                    [data.name, data.ticker, id]
                );
            } catch (err) {
                throw mapDatabaseError(err);
            }
        },

        async remove(id) {
            try {
                const item = await db.get('DELETE FROM currencies WHERE id = ? RETURNING id', [id]);
                return Boolean(item);
            } catch (err) {
                throw mapDatabaseError(err);
            }
        }
    };
}

module.exports = createCurrencyRepository;