import errors = require('../errors/errors');
import type { Database } from '../types/database';
import type { Currency, CreateCurrencyInput } from '../types/models';

const { ConflictError, DatabaseError } = errors;
interface SqliteError {
    code?: string;
    message: string;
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
        err.message.includes('currencies.ticker')
    ) {
        return new ConflictError('Currency ticker already exists', ['ticker']);
    }

    if (
        isSqliteError(err) && err.code === 'SQLITE_CONSTRAINT' && 
        err.message.includes('FOREIGN KEY')
    ) {
        return new ConflictError('Currency is used by address items', ['id']);
    }

    return new DatabaseError('Currency database operation failed');
}

interface CurrencyRepository {
    findAll(): Promise<Currency[]>;
    findById(id: number): Promise<Currency | null>;
    findByTicker(ticker: string): Promise<Currency | null>;
    create(data: CreateCurrencyInput): Promise<Currency>;
    update(id: number, data: CreateCurrencyInput): Promise<Currency | null>;
    remove(id: number): Promise<boolean>;
}

function createCurrencyRepository(db: Database): CurrencyRepository {
    return {
        findAll() {
            return db.transaction((tx) => {
                return tx.all<Currency>('SELECT id, name, ticker FROM currencies ORDER BY id');
            }, { mode: 'DEFERRED' });
        },

        findById(id: number) {
            return db.transaction((tx) => {
                return tx.get<Currency>('SELECT id, name, ticker FROM currencies WHERE id = ?', [id]);
            }, { mode: 'DEFERRED' });
        },

        findByTicker(ticker: string) {
            return db.transaction((tx) => {
                return tx.get<Currency>('SELECT id, name, ticker FROM currencies WHERE ticker = ?', [ticker]);
            }, { mode: 'DEFERRED' });
        },

        async create(data: CreateCurrencyInput) {
            try {
                const item = await db.transaction((tx) => {
                    return tx.get<Currency>('INSERT INTO currencies (name, ticker) VALUES (?, ?) RETURNING id, name, ticker',
                        [data.name, data.ticker]
                    );
                });

                if (!item) {
                    throw new DatabaseError('Currency database operation failed');
                }

                return item;
            } catch (err) {
                throw mapDatabaseError(err);
            }
        },

        async update(id: number, data: CreateCurrencyInput) {
            try {
                return await db.transaction((tx) => {
                    return tx.get<Currency>('UPDATE currencies SET name = ?, ticker = ? WHERE id = ? RETURNING id, name, ticker',
                        [data.name, data.ticker, id]
                    );
                });
            } catch (err) {
                throw mapDatabaseError(err);
            }
        },

        async remove(id: number) {
            try {
                const item = await db.transaction((tx) => {
                    return tx.get<{ id: number }>('DELETE FROM currencies WHERE id = ? RETURNING id', [id]);
                });

                return Boolean(item);
            } catch (err) {
                throw mapDatabaseError(err);
            }
        }
    };
}

export = createCurrencyRepository;