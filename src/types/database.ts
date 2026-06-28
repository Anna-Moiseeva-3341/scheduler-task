type SqlParam = string | number | null;

interface RunResult {
    lastID: number;
    changes: number;
}

type TransactionMode = 'DEFERRED' | 'IMMEDIATE' | 'EXCLUSIVE';

interface TransactionOptions {
    mode?: TransactionMode;
}

interface Database {
    run(sql: string, params?: SqlParam[]): Promise<RunResult>;
    get<T>(sql: string, params?: SqlParam[]): Promise<T | null>;
    all<T>(sql: string, params?: SqlParam[]): Promise<T[]>;
    exec(sql: string): Promise<void>;
    transaction<T>(
        callback: (tx: Database) => Promise<T> | T,
        options?: TransactionOptions
    ): Promise<T>;
    close(): Promise<void>;
}

export type {
    Database,
    RunResult,
    SqlParam,
    TransactionMode,
    TransactionOptions
};