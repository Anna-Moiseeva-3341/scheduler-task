import type { Server } from 'node:http';
import type { Application } from 'express';

type ServerLogger = {
    info(message: string): void;
};

function startServer(app: Application, port: number, logger: ServerLogger): Server {
    return app.listen(port, () => {
        logger.info(`Server is up at http://localhost:${port}`);
    });
}

export = startServer;