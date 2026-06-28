import validateEnv from '../src/config/validateEnv';
import errors from '../src/errors/errors';

const { ConfigurationError } = errors;

const validJwtKey = 'a'.repeat(64);

function createEnv(overrides: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
    return {
        JWT_KEY: validJwtKey,
        PORT: '3000',
        DEFAULT_INTERVAL: '60000',
        LOG_LEVEL: 'debug',
        DATABASE_PATH: './data/app.sqlite',
        ...overrides
    };
}

test('validateEnv uses defaults for omitted optional environment values', () => {
    const config = validateEnv({
        JWT_KEY: validJwtKey
    });

    expect(config.port).toBe(3000);
    expect(config.defaultInterval).toBe(60000);
    expect(config.logLevel).toBe('debug');
    expect(config.databasePath).toBe('./data/app.sqlite');
    expect(config.bitcoinApiBaseUrl).toBe('https://blockstream.info/api');
});

test('validateEnv rejects invalid numeric environment values', () => {
    expect(() => validateEnv(createEnv({ PORT: 'abc' }))).toThrow(ConfigurationError);
    expect(() => validateEnv(createEnv({ PORT: '70000' }))).toThrow(ConfigurationError);
    expect(() => validateEnv(createEnv({ DEFAULT_INTERVAL: '0' }))).toThrow(ConfigurationError);
    expect(() => validateEnv(createEnv({ DEFAULT_INTERVAL: '1.5' }))).toThrow(ConfigurationError);
});

test('validateEnv rejects invalid strings', () => {
    expect(() => validateEnv(createEnv({ JWT_KEY: 'short' }))).toThrow(ConfigurationError);
    expect(() => validateEnv(createEnv({ LOG_LEVEL: 'verbose' }))).toThrow(ConfigurationError);
    expect(() => validateEnv(createEnv({ DATABASE_PATH: '' }))).toThrow(ConfigurationError);
    expect(() => validateEnv(createEnv({ BITCOIN_API_BASE_URL: 'not-url' }))).toThrow(ConfigurationError);
});

test('validateEnv accepts bitcoin API base URL', () => {
    const config = validateEnv(createEnv({
        BITCOIN_API_BASE_URL: 'https://bitcoin.test/api/'
    }));

    expect(config.bitcoinApiBaseUrl).toBe('https://bitcoin.test/api');
});