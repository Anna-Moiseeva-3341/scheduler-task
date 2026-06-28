type SchedulerLogger = {
    info(message: string): void;
};

type TaskFunction = () => void;
type IntervalId = ReturnType<typeof setInterval>;

class Scheduler {
    private logger: SchedulerLogger;
    private defaultInterval: number;
    private tasks: Map<string, IntervalId>;

    constructor(logger: SchedulerLogger, defaultInterval: number) {
        this.logger = logger;
        this.defaultInterval = defaultInterval;
        this.tasks = new Map();
    }

    scheduleTask(name: string, taskFunc: TaskFunction, interval = this.defaultInterval): IntervalId {
        this.logger.info(`Task "${name}" scheduled every ${interval}ms`);

        const intervalId = setInterval(taskFunc, interval);
        this.tasks.set(name, intervalId);

        return intervalId;
    }

    stopTask(name: string): void {
        const intervalId = this.tasks.get(name);

        if (!intervalId) {
            return;
        }

        clearInterval(intervalId);
        this.tasks.delete(name);
        this.logger.info(`Task "${name}" stopped`);
    }

    stopAll(): void {
        this.tasks.forEach((intervalId, name) => {
            clearInterval(intervalId);
            this.logger.info(`Task "${name}" stopped`);
        });

        this.tasks.clear();
    }
}

export = Scheduler;