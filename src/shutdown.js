function createShutdown(logger, exit = process.exit) {
    let isShuttingDown = false;

    return async function shutdown(signal, resources) {
        if (isShuttingDown) {
            return;
        }

        isShuttingDown = true;
        logger.info(`Received ${signal}, shutting down`);

        resources.scheduler.stopAll();

        await new Promise((resolve, reject) => {
            resources.server.close((err) => err ? reject(err) : resolve());
        });

        await resources.db.close();

        logger.info('Shutdown completed');
        exit(0);
    };
}

module.exports = createShutdown;