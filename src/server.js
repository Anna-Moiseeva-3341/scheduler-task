function startServer(app, port, logger) {
    return app.listen(port, () => {
        logger.info(`Server is up at http://localhost:${port}`);
    });
}

module.exports = startServer;