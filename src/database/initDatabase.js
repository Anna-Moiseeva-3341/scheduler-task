async function initDatabase(db) {
    await db.exec(`
        CREATE TABLE IF NOT EXISTS currencies (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            ticker TEXT NOT NULL UNIQUE
        )    
    `);

    await db.exec(`
        CREATE TABLE IF NOT EXISTS prices (
            symbol TEXT PRIMARY KEY,
            base_asset TEXT NOT NULL,
            quote_asset TEXT NOT NULL,
            price TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
    `);
}

module.exports = initDatabase;