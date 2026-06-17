const { ConflictError, DatabaseError } = require('../errors/errors');

function mapDatabaseError(err) {
    if (
        err.code === 'SQLITE_CONSTRAINT' && err.message.includes('addresses.currency_id, addresses.address')
    ) {
        return new ConflictError('Address already exists for currency', ['currencyId', 'address']);
    }

    return new DatabaseError('Address database operation failed');
}

function mapAddress(row) {
    if (!row) {
        return null;
    }

    return {
        id: row.id,
        currencyId: row.currency_id,
        name: row.name,
        address: row.address,
        createdAt: row.created_at,
        updatedAt: row.updated_at
    };
}

function createAddressRepository(db) {
    return {
        findAll() {
            return db.transaction(async (tx) => {
                const rows = await tx.all('SELECT id, currency_id, name, address, created_at, updated_at FROM addresses ORDER BY id');
                return rows.map(mapAddress);
            }, { mode: 'DEFERRED' });
        },

        findById(id) {
            return db.transaction(async (tx) => {
                const row = await tx.get('SELECT id, currency_id, name, address, created_at, updated_at FROM addresses WHERE id = ?',
                    [id]
                );
                return mapAddress(row);
            }, { mode: 'DEFERRED' });
        },

        async create(data) {
            const now = new Date().toISOString();

            try {
                const row = await db.transaction((tx) => {
                    return tx.get(`
                        INSERT INTO addresses (currency_id, name, address, created_at, updated_at)
                        VALUES (?, ?, ?, ?, ?)
                        RETURNING id, currency_id, name, address, created_at, updated_at
                    `, [data.currencyId, data.name, data.address, now, now]);
                });

                return mapAddress(row);
            } catch (err) {
                throw mapDatabaseError(err);
            }
        },

        async update(id, data) {
            const now = new Date().toISOString();

            try {
                const row = await db.transaction((tx) => {
                    return tx.get(`
                        UPDATE addresses
                        SET currency_id = ?, name = ?, address = ?, updated_at = ?
                        WHERE id = ?
                        RETURNING id, currency_id, name, address, created_at, updated_at
                    `, [data.currencyId, data.name, data.address, now, id]);
                });

                return mapAddress(row);
            } catch (err) {
                throw mapDatabaseError(err);
            }
        },

        async remove(id) {
            try {
                const item = await db.transaction((tx) => {
                    return tx.get('DELETE FROM addresses WHERE id = ? RETURNING id', [id]);
                });

                return Boolean(item);
            } catch (err) {
                throw mapDatabaseError(err);
            }
        }
    };
}

module.exports = createAddressRepository;
