import type { Database } from '../types/database';

async function initDatabase(db: Database): Promise<void> {
    await db.transaction(async (tx) => {
        await tx.exec(`
            CREATE TABLE IF NOT EXISTS currencies (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                ticker TEXT NOT NULL UNIQUE
            )
        `);

        await tx.exec(`
            CREATE TABLE IF NOT EXISTS prices (
                symbol TEXT PRIMARY KEY,
                base_asset TEXT NOT NULL,
                quote_asset TEXT NOT NULL,
                price TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
        `);

        await tx.exec(`
            CREATE TABLE IF NOT EXISTS addresses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                currency_id INTEGER NOT NULL,
                name TEXT NOT NULL,
                address TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                UNIQUE(currency_id, address),
                FOREIGN KEY(currency_id) REFERENCES currencies(id)
            )    
        `);

        await tx.exec(`
            CREATE TABLE IF NOT EXISTS price_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                symbol TEXT NOT NULL,
                base_asset TEXT NOT NULL,
                quote_asset TEXT NOT NULL,
                price TEXT NOT NULL,
                fetched_at TEXT NOT NULL
            )    
        `);
    });
}

export = initDatabase;
