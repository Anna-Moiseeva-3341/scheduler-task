const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const TRANSACTION_MODES = new Set(['DEFERRED', 'IMMEDIATE', 'EXCLUSIVE']);

function ensureDatabaseDirectory(databasePath) {
    if (databasePath === ':memory:') {
        return;
    }

    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
}

function normalizeTransactionMode(mode) {
    const normalizedMode = String(mode || 'IMMEDIATE').toUpperCase();

    if (!TRANSACTION_MODES.has(normalizedMode)) {
        throw new Error('Unsupported SQLite transaction mode');
    }

    return normalizedMode;
}

function createSqliteDatabase(databasePath) {
    ensureDatabaseDirectory(databasePath);
    const rawDb = new sqlite3.Database(databasePath);
    let transactionQueue = new Promise((resolve, reject) => {
        rawDb.run('PRAGMA foreign_keys = ON', (err) => {
            if (err) {
                reject(err);
                return;
            }

            resolve();
        });
    });

    const database = {
        run(sql, params = []) {
            return new Promise((resolve, reject) => {
                rawDb.run(sql, params, function (err) {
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

        get(sql, params = []) {
            return new Promise((resolve, reject) => {
                rawDb.get(sql, params, (err, row) => {
                    if (err) {
                        reject(err);
                        return;
                    }

                    resolve(row || null);
                });
            });
        },

        all(sql, params = []) {
            return new Promise((resolve, reject) => {
                rawDb.all(sql, params, (err, rows) => {
                    if (err) {
                        reject(err);
                        return;
                    }

                    resolve(rows);
                });
            });
        },

        exec(sql) {
            return new Promise((resolve, reject) => {
                rawDb.exec(sql, (err) => {
                    if (err) {
                        reject(err);
                        return;
                    }

                    resolve();
                });
            });
        },

        async transaction(callback, options = {}) {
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
                            err.rollbackError = rollbackErr;
                        }
                    }

                    throw err;
                }
            };

            const queuedTransaction = transactionQueue.then(runTransaction, runTransaction);
            transactionQueue = queuedTransaction.catch(() => {});

            return queuedTransaction;
        },

        close() {
            return new Promise((resolve, reject) => {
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

module.exports = createSqliteDatabase;
