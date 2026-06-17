const Scheduler = require('../src/scheduler');

afterEach(() => {
    jest.useRealTimers();
});

test('task executes every 10 sec', () => {
    jest.useFakeTimers();

    const mockLogger = { info: jest.fn() };
    const mockTask = jest.fn();
    const scheduler = new Scheduler(mockLogger, 10000);

    scheduler.scheduleTask('test-task', mockTask);

    expect(mockTask).not.toHaveBeenCalled();

    jest.advanceTimersByTime(10000);
    expect(mockTask).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(30000);
    expect(mockTask).toHaveBeenCalledTimes(4);
});

test('stopTask stops selected task only', () => {
    jest.useFakeTimers();

    const logger = { info: jest.fn() };
    const scheduler = new Scheduler(logger, 1000);
    const firstTask = jest.fn();
    const secondTask = jest.fn();

    scheduler.scheduleTask('first', firstTask);
    scheduler.scheduleTask('second', secondTask);

    jest.advanceTimersByTime(1000);

    scheduler.stopTask('first');
    jest.advanceTimersByTime(1000);

    expect(firstTask).toHaveBeenCalledTimes(1);
    expect(secondTask).toHaveBeenCalledTimes(2);
});

test('stopAll stops all scheduled tasks', () => {
    jest.useFakeTimers();

    const logger = { info: jest.fn() };
    const scheduler = new Scheduler(logger, 1000);
    const firstTask = jest.fn();
    const secondTask = jest.fn();

    scheduler.scheduleTask('first', firstTask);
    scheduler.scheduleTask('second', secondTask);

    jest.advanceTimersByTime(1000);

    scheduler.stopAll();

    expect(firstTask).toHaveBeenCalledTimes(1);
    expect(secondTask).toHaveBeenCalledTimes(1);
});
