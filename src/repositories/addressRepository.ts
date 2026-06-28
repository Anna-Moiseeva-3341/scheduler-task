import errors = require('../errors/errors');
import type { Database } from '../types/database';
import type { Address, CreateAddressInput } from '../types/models';

const { ConflictError, DatabaseError } = errors;
interface SqliteError {
    code?: string;
    message: string;
}

interface AddressRow {
    id: number;
    currency_id: number;
    name: string;
    address: string;
    created_at: string;
    updated_at: string;
}

function isSqliteError(err: unknown): err is SqliteError {
    return (
        typeof err === 'object' && err !== null &&
        'message' in err && typeof(err as SqliteError).message === 'string'
    );
}

function mapDatabaseError(err: unknown): Error {
    if (
        isSqliteError(err) && err.code === 'SQLITE_CONSTRAINT' && 
        err.message.includes('addresses.currency_id, addresses.address')
    ) {
        return new ConflictError('Address already exists for currency', ['currencyId', 'address']);
    }

    return new DatabaseError('Address database operation failed');
}

function mapAddress(row: AddressRow): Address {
    return {
        id: row.id,
        currencyId: row.currency_id,
        name: row.name,
        address: row.address,
        createdAt: row.created_at,
        updatedAt: row.updated_at
    };
}

function mapNullableAddress(row: AddressRow | null): Address | null {
    return row ? mapAddress(row) : null;
}

interface AddressRepository {
    findAll(): Promise<Address[]>;
    findById(id: number): Promise<Address | null>;
    create(data: CreateAddressInput): Promise<Address>;
    update(id: number, data: CreateAddressInput): Promise<Address | null>;
    remove(id: number): Promise<boolean>;
}

function createAddressRepository(db: Database): AddressRepository {
    return {
        findAll() {
            return db.transaction(async (tx) => {
                const rows = await tx.all<AddressRow>('SELECT id, currency_id, name, address, created_at, updated_at FROM addresses ORDER BY id');
                return rows.map(mapAddress);
            }, { mode: 'DEFERRED' });
        },

        findById(id: number) {
            return db.transaction(async (tx) => {
                const row = await tx.get<AddressRow>('SELECT id, currency_id, name, address, created_at, updated_at FROM addresses WHERE id = ?',
                    [id]
                );
                return mapNullableAddress(row);
            }, { mode: 'DEFERRED' });
        },

        async create(data: CreateAddressInput) {
            const now = new Date().toISOString();

            try {
                const row = await db.transaction((tx) => {
                    return tx.get<AddressRow>(`
                        INSERT INTO addresses (currency_id, name, address, created_at, updated_at)
                        VALUES (?, ?, ?, ?, ?)
                        RETURNING id, currency_id, name, address, created_at, updated_at
                    `, [data.currencyId, data.name, data.address, now, now]);
                });

                if (!row) {
                    throw new DatabaseError('Address database operation failed');
                }

                return mapAddress(row);
            } catch (err) {
                throw mapDatabaseError(err);
            }
        },

        async update(id: number, data: CreateAddressInput) {
            const now = new Date().toISOString();

            try {
                const row = await db.transaction((tx) => {
                    return tx.get<AddressRow>(`
                        UPDATE addresses
                        SET currency_id = ?, name = ?, address = ?, updated_at = ?
                        WHERE id = ?
                        RETURNING id, currency_id, name, address, created_at, updated_at
                    `, [data.currencyId, data.name, data.address, now, id]);
                });

                return mapNullableAddress(row);
            } catch (err) {
                throw mapDatabaseError(err);
            }
        },

        async remove(id: number) {
            try {
                const item = await db.transaction((tx) => {
                    return tx.get<{ id: number }>('DELETE FROM addresses WHERE id = ? RETURNING id', [id]);
                });

                return Boolean(item);
            } catch (err) {
                throw mapDatabaseError(err);
            }
        }
    };
}

export = createAddressRepository;