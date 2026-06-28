import errors = require('../errors/errors');

const { ConfigurationError } = errors;

const VALID_LOG_LEVELS = ['trace', 'debug', 'info', 'warn', 'error'] as const;
type LogLevel = typeof VALID_LOG_LEVELS[number];

interface AppConfig {
    appName: string;
    version: string;
    port: number;
    jwtKey: string;
    defaultInterval: number;
    logLevel: LogLevel;
    databasePath: string;
    bitcoinApiBaseUrl: string;
}

interface PositiveIntegerOptions {
    max?: number;
    message?: string;
}

const DEFAULT_PORT = 3000;
const DEFAULT_INTERVAL = 60000;
const DEFAULT_LOG_LEVEL: LogLevel = 'debug';
const DEFAULT_DATABASE_PATH = './data/app.sqlite';
const DEFAULT_BITCOIN_API_BASE_URL = 'https://blockstream.info/api';

function isLogLevel(value: unknown): value is LogLevel {
    return typeof value === 'string' && VALID_LOG_LEVELS.includes(value as LogLevel);
}

function readEnv(env: NodeJS.ProcessEnv, name: string, defaultValue?: string): string | undefined {
    if (Object.prototype.hasOwnProperty.call(env, name)) {
        return env[name];
    }

    return defaultValue;
}

function parsePositiveInteger(
    rawValue: unknown,
    name: string,
    errors: string[],
    options: PositiveIntegerOptions = {}
): number | null {
    if (typeof rawValue !== 'string' || !/^\d+$/.test(rawValue.trim())) {
        errors.push(`${name} must be a positive integer`);
        return null;
    }

    const value = Number(rawValue);
    const max = options.max;

    if (!Number.isInteger(value) || value <= 0 || (max !== undefined && value > max)) {
        errors.push(options.message || `${name} must be a positive integer`);
        return null;
    }

    return value;
}

function validateUrl(rawValue: unknown, name: string, errors: string[]): string | null {
    if (typeof rawValue !== 'string' || rawValue.trim() === '') {
        errors.push(`${name} must be a valid URL`);
        return null;
    }

    try {
        return new URL(rawValue.trim()).toString().replace(/\/$/, '');
    } catch {
        errors.push(`${name} must be a valid URL`);
        return null;
    }
}

function validateEnv(env: NodeJS.ProcessEnv = process.env): AppConfig {
    const errors: string[] = [];

    const jwtKey = readEnv(env, 'JWT_KEY');
    if (typeof jwtKey !== 'string' || jwtKey.length !== 64) {
        errors.push('JWT_KEY must be a 64 character string');
    }

    const logLevel = readEnv(env, 'LOG_LEVEL', DEFAULT_LOG_LEVEL);
    if (!isLogLevel(logLevel)) {
        errors.push(`LOG_LEVEL must be one of: ${VALID_LOG_LEVELS.join(', ')}`);
    }

    const port = parsePositiveInteger(
        readEnv(env, 'PORT', String(DEFAULT_PORT)),
        'PORT',
        errors,
        {
            max: 65535,
            message: 'PORT must be a positive integer between 1 and 65535'
        }
    );

    const interval = parsePositiveInteger(
        readEnv(env, 'DEFAULT_INTERVAL', String(DEFAULT_INTERVAL)),
        'DEFAULT_INTERVAL',
        errors
    );

    const dbPath = readEnv(env, 'DATABASE_PATH', DEFAULT_DATABASE_PATH);
    if (typeof dbPath !== 'string' || dbPath.trim() === '') {
        errors.push('DATABASE_PATH must be a non-empty string');
    }

    const bitcoinApiBaseUrl = validateUrl(
        readEnv(env, 'BITCOIN_API_BASE_URL', DEFAULT_BITCOIN_API_BASE_URL),
        'BITCOIN_API_BASE_URL',
        errors
    );

    if (
        errors.length > 0 ||
        port === null ||
        interval === null ||
        bitcoinApiBaseUrl === null ||
        typeof jwtKey !== 'string' ||
        typeof dbPath !== 'string' ||
        !isLogLevel(logLevel)
    ) {
        throw new ConfigurationError('Environment validation failed', errors);
    }

    return {
        appName: 'CustomScheduler',
        version: '1.0.0',
        port,
        jwtKey,
        defaultInterval: interval,
        logLevel,
        databasePath: dbPath,
        bitcoinApiBaseUrl
    };
}

export = validateEnv;