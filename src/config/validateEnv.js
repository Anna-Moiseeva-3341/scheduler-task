const { ConfigurationError } = require('../errors/errors');

const DEFAULT_PORT = 3000;
const DEFAULT_INTERVAL = 60000;
const DEFAULT_LOG_LEVEL = 'debug';
const DEFAULT_DATABASE_PATH = './data/app.sqlite';
const DEFAULT_BITCOIN_API_BASE_URL = 'https://blockstream.info/api';
const VALID_LOG_LEVELS = ['trace', 'debug', 'info', 'warn', 'error'];

function readEnv(env, name, defaultValue) {
    if (Object.prototype.hasOwnProperty.call(env, name)) {
        return env[name];
    }

    return defaultValue;
}

function parsePositiveInteger(rawValue, name, errors, options = {}) {
    if (typeof rawValue !== 'string' || !/^\d+$/.test(rawValue.trim())) {
        errors.push(`${name} must be a positive integer`);
        return null;
    }

    const value = Number(rawValue);
    const max = options.max;

    if (!Number.isInteger(value) || value <= 0 || (max && value > max)) {
        errors.push(options.message || `${name} must be a positive integer`);
        return null;
    }

    return value;
}

function validateUrl(rawValue, name, errors) {
    if (typeof rawValue !== 'string' || rawValue.trim() === '') {
        errors.push(`${name} must be a valid URL`);
        return null;
    }

    try {
        return new URL(rawValue.trim()).toString().replace(/\/$/, '');
    } catch (err) {
        errors.push(`${name} must be a valid URL`);
        return null;
    }
}

function validateEnv(env = process.env) {
    const errors = [];

    const jwtKey = readEnv(env, 'JWT_KEY');
    if (typeof jwtKey !== 'string' || jwtKey.length !== 64) {
        errors.push('JWT_KEY must be a 64 character string');
    }

    const logLevel = readEnv(env, 'LOG_LEVEL', DEFAULT_LOG_LEVEL);
    if (typeof logLevel !== 'string' || !VALID_LOG_LEVELS.includes(logLevel)) {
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

    if (errors.length > 0) {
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

module.exports = validateEnv;
