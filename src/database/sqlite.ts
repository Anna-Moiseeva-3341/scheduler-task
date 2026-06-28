import fs = require('node:fs');
import path = require('node:path');
import sqlite3 = require('sqlite3');
import type {
    Database,
    RunResult,
    SqlParam,
    TransactionMode,
    TransactionOptions
} from '../types/database';

const sqlite = sqlite3.verbose();
const TRANSACTION_MODES: ReadonlySet<TransactionMode> = new Set(['DEFERRED', 'IMMEDIATE', 'EXCLUSIVE']);

function ensureDatabaseDirectory(databasePath: string): void {
    if (databasePath === ':memory:') {
        return;
    }

    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
}

function isTransactionMode(value: string): value is TransactionMode {
    return TRANSACTION_MODES.has(value as TransactionMode);
}

function normalizeTransactionMode(mode: TransactionOptions['mode'] = 'IMMEDIATE'): TransactionMode {
    const normalizedMode = String(mode).toUpperCase();

    if (!isTransactionMode(normalizedMode)) {
        throw new Error('Unsupported SQLite transaction mode');
    }

    return normalizedMode;
}

function createSqliteDatabase(databasePath: string): Database {
    ensureDatabaseDirectory(databasePath);
    const rawDb = new sqlite.Database(databasePath);
    let transactionQueue: Promise<unknown> = new Promise<void>((resolve, reject) => {
        rawDb.run('PRAGMA foreign_keys = ON', (err) => {
            if (err) {
                reject(err);
                return;
            }

            resolve();
        });
    });

    const database: Database = {
        run(sql: string, params: SqlParam[] = []): Promise<RunResult> {
            return new Promise<RunResult>((resolve, reject) => {
                rawDb.run(sql, params, function (this: { lastID: number; changes: number }, err) {
                    if (err) {
                        reject(err);
                        return;
                    }

                    resolve({
                        lastID: this.lastID,
                        changes: this.changes
                    });
                });
            });
        },

        get<T>(sql: string, params: SqlParam[] = []): Promise<T | null> {
            return new Promise<T | null>((resolve, reject) => {
                rawDb.get(sql, params, (err, row: T | undefined) => {
                    if (err) {
                        reject(err);
                        return;
                    }

                    resolve(row || null);
                });
            });
        },

        all<T>(sql: string, params: SqlParam[] = []): Promise<T[]> {
            return new Promise<T[]>((resolve, reject) => {
                rawDb.all(sql, params, (err, rows: T[]) => {
                    if (err) {
                        reject(err);
                        return;
                    }

                    resolve(rows);
                });
            });
        },

        exec(sql: string): Promise<void> {
            return new Promise<void>((resolve, reject) => {
                rawDb.exec(sql, (err) => {
                    if (err) {
                        reject(err);
                        return;
                    }

                    resolve();
                });
            });
        },

        async transaction<T>(
            callback: (tx: Database) => Promise<T> | T,
            options: TransactionOptions = {}
        ): Promise<T> {
            const runTransaction = async () => {
                const mode = normalizeTransactionMode(options.mode);

                await database.exec(`BEGIN ${mode} TRANSACTION`);

                try {
                    const result = await callback(database);
                    await database.exec('COMMIT');
                    return result;
                } catch (err) {
                    try {
                        await database.exec('ROLLBACK');
                    } catch (rollbackErr) {
                        if (err && typeof err === 'object') {
                            (err as { rollbackError?: unknown }).rollbackError = rollbackErr;
                        }
                    }

                    throw err;
                }
            };

            const queuedTransaction = transactionQueue.then(runTransaction, runTransaction);
            transactionQueue = queuedTransaction.catch(() => {});

            return queuedTransaction;
        },

        close(): Promise<void> {
            return new Promise<void>((resolve, reject) => {
                rawDb.close((err) => {
                    if (err) {
                        reject(err);
                        return;
                    }

                    resolve();
                });
            });
        }
    };

    return database;
}

export = createSqliteDatabase;
