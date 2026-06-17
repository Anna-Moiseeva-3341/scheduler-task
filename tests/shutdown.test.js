const createShutdown = require('../src/shutdown');

test('shutdown stops scheduler, closes server and db', async () => {
    const logger = { info: jest.fn(), error: jest.fn() };
    const exit = jest.fn();
    const shutdown = createShutdown(logger, exit);

    const resources = {
        scheduler: { stopAll: jest.fn() },
        server: { close: jest.fn((callback) => callback()) },
        db: { close: jest.fn().mockResolvedValue() }
    };

    await shutdown('SIGTERM', resources);

    expect(resources.scheduler.stopAll).toHaveBeenCalledTimes(1);
    expect(resources.server.close).toHaveBeenCalledTimes(1);
    expect(resources.db.close).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledWith(0);
});

test('shutdown runs once', async () => {
    const logger = { info: jest.fn(), error: jest.fn() };
    const exit = jest.fn();
    const shutdown = createShutdown(logger, exit);

    const resources = {
        scheduler: { stopAll: jest.fn() },
        server: { close: jest.fn((callback) => callback()) },
        db: { close: jest.fn().mockResolvedValue() }
    };

    await shutdown('SIGINT', resources);
    await shutdown('SIGTERM', resources);

    expect(resources.scheduler.stopAll).toHaveBeenCalledTimes(1);
    expect(resources.server.close).toHaveBeenCalledTimes(1);
    expect(resources.db.close).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledTimes(1);  
});

test('shutdown rejects when server close fails', async () => {
    const logger = { info: jest.fn(), error: jest.fn() };
    const exit = jest.fn();
    const shutdown = createShutdown(logger, exit);
    const closeError = new Error('close failed');

    const resources = {
        scheduler: { stopAll: jest.fn() },
        server: { close: jest.fn((callback) => callback(closeError)) },
        db: { close: jest.fn() }
    };

    await expect(shutdown('SIGTERM', resources)).rejects.toThrow('close failed');

    expect(resources.scheduler.stopAll).toHaveBeenCalled();
    expect(resources.db.close).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();
});