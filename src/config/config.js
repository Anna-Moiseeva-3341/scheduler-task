require('dotenv').config();
const { ConfigurationError } = require('../errors/errors');

function validateEnv() {
    const errors = [];

    const jwtKey = process.env.JWT_KEY;
    if (!jwtKey || jwtKey.length !== 64) {
        errors.push('JWT_KEY must be a 64 character string');
    }

    const validLogLevels = ['trace', 'debug', 'info', 'warn', 'error'];
    const logLevel = process.env.LOG_LEVEL || 'debug';
    if (!validLogLevels.includes(logLevel)) {
        errors.push(`LOG_LEVEL must be one of: ${validLogLevels.join(', ')}`);
    }

    const port = Number(process.env.PORT) || 3000;
    if (!Number.isInteger(port) || port <= 0 || port > 65535) {
        errors.push('PORT must be a positive integer between 1 and 65535');
    }

    const interval = Number(process.env.DEFAULT_INTERVAL) || 60000;
    if (!Number.isInteger(interval) || interval <= 0) {
        errors.push('DEFAULT_INTERVAL must be a positive integer');
    }

    const dbPath = process.env.DATABASE_PATH || './data/app.sqlite'

    if (errors.length > 0) {
        throw new ConfigurationError('Environment validation failed', errors);
    }

    return {
        appName: 'CustomScheduler',
        version: '1.0.0',
        port: port,
        jwtKey: jwtKey,
        defaultInterval: interval,
        logLevel: logLevel,
        databasePath: dbPath,
    }
};

module.exports = validateEnv();