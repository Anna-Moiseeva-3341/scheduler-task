interface ShutdownLogger {
    info(message: string): void;
}

interface ShutdownScheduler {
    stopAll(): void;
}

interface ShutdownServer {
    close(callback?: (err?: Error) => void): void;
}

interface ShutdownDatabase {
    close(): Promise<void>;
}

interface ShutdownResources {
    scheduler: ShutdownScheduler;
    server: ShutdownServer;
    db: ShutdownDatabase;
}

type ExitFn = (code?: number) => never | void;

function closeServer(server: ShutdownServer): Promise<void> {
    return new Promise((resolve, reject) => {
        server.close((err) => err ? reject(err) : resolve());
    });
}

function createShutdown(logger: ShutdownLogger, exit: ExitFn = process.exit):
(signal: string, resources: ShutdownResources) => Promise<void> {
    let isShuttingDown = false;

    return async function shutdown(signal: string, resources: ShutdownResources): Promise<void> {
        if (isShuttingDown) {
            return;
        }

        isShuttingDown = true;
        logger.info(`Received ${signal}, shutting down`);

        resources.scheduler.stopAll();

        await closeServer(resources.server);
        await resources.db.close();

        logger.info('Shutdown completed');
        exit(0);
    };
}

export = createShutdown;
