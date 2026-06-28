import createShutdown from '../src/shutdown';

type CloseCallback = (err?: Error) => void;

function createLogger() {
    return {
        info: jest.fn<void, [string]>()
    };
}

function createResources(closeError?: Error) {
    return {
        scheduler: { stopAll: jest.fn<void, []>() },
        server: {
            close: jest.fn<void, [callback?: CloseCallback]>((callback) => {
                callback?.(closeError);
            })
        },
        db: { close: jest.fn<Promise<void>, []>().mockResolvedValue(undefined) }
    };
}

test('shutdown stops scheduler, closes server and db', async () => {
    const resources = createResources();
    const logger = createLogger();
    const exit = jest.fn<void, [number?]>();
    const shutdown = createShutdown(logger, exit);

    await shutdown('SIGTERM', resources);

    expect(resources.scheduler.stopAll).toHaveBeenCalledTimes(1);
    expect(resources.server.close).toHaveBeenCalledTimes(1);
    expect(resources.db.close).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledWith(0);
});

test('shutdown runs once', async () => {
    const resources = createResources();
    const logger = createLogger();
    const exit = jest.fn<void, [number?]>();
    const shutdown = createShutdown(logger, exit);

    await shutdown('SIGINT', resources);
    await shutdown('SIGTERM', resources);

    expect(resources.scheduler.stopAll).toHaveBeenCalledTimes(1);
    expect(resources.server.close).toHaveBeenCalledTimes(1);
    expect(resources.db.close).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledTimes(1);
});

test('shutdown rejects when server close fails', async () => {
    const resources = createResources(new Error('close failed'));
    const logger = createLogger();
    const exit = jest.fn<void, [number?]>();
    const shutdown = createShutdown(logger, exit);

    await expect(shutdown('SIGTERM', resources)).rejects.toThrow('close failed');

    expect(resources.scheduler.stopAll).toHaveBeenCalled();
    expect(resources.db.close).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();
});