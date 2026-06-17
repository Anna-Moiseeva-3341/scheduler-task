class Scheduler {
    constructor(logger, defaultInterval) {
        this.logger = logger;
        this.defaultInterval = defaultInterval;
        this.tasks = new Map();
    }

    scheduleTask(name, taskFunc, interval = this.defaultInterval) {
        this.logger.info(`Task "${name}" scheduled every ${interval}ms`);

        const intervalId = setInterval(taskFunc, interval);
        this.tasks.set(name, intervalId);

        return intervalId;
    }

    stopTask(name) {
        const intervalId = this.tasks.get(name);

        if (!intervalId) {
            return;
        }

        clearInterval(intervalId);
        this.tasks.delete(name);
        this.logger.info(`Task "${name}" stopped`);
    }

    stopAll() {
        this.tasks.forEach((intervalId, name) => {
            clearInterval(intervalId);
            this.logger.info(`Task "${name}" stopped`);
        });

        this.tasks.clear();
    }
}

module.exports = Scheduler;