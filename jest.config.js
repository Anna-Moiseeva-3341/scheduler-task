module.exports = {
    testEnvironment: 'node',
    testMatch: ['**/tests/**/*.test.ts'],
    transform: {
        '^.+\\.ts$': ['ts-jest', {
            tsconfig: 'tsconfig.test.json'
        }]
    },
    moduleNameMapper: {
        '^../src/(.*)$': '<rootDir>/src/$1',
        '^../../src/(.*)$': '<rootDir>/src/$1'
    }
};
