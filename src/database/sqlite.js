const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

function ensureDatabaseDirectory(databasePath) {
    if (databasePath === ':memory:') {
        return;
    }

    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
}

function createSqliteDatabase(databasePath) {
    ensureDatabaseDirectory(databasePath);
    const rawDb = new sqlite3.Database(databasePath);

    return {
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
}

module.exports = createSqliteDatabase;