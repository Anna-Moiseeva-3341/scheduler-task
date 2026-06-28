import Scheduler from '../src/scheduler';

function createScheduler(defaultInterval = 1000): Scheduler {
    return new Scheduler({ info: jest.fn<void, [string]>() }, defaultInterval);
}

afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
});

test('task executes every default interval', () => {
    jest.useFakeTimers();

    const scheduler = createScheduler(10000);
    const mockTask = jest.fn();

    scheduler.scheduleTask('test-task', mockTask);

    expect(mockTask).not.toHaveBeenCalled();

    jest.advanceTimersByTime(10000);
    expect(mockTask).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(30000);
    expect(mockTask).toHaveBeenCalledTimes(4);
});

test('stopTask stops selected task only', () => {
    jest.useFakeTimers();

    const scheduler = createScheduler();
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

    const scheduler = createScheduler();
    const firstTask = jest.fn();
    const secondTask = jest.fn();

    scheduler.scheduleTask('first', firstTask);
    scheduler.scheduleTask('second', secondTask);

    jest.advanceTimersByTime(1000);

    scheduler.stopAll();
    jest.advanceTimersByTime(1000);

    expect(firstTask).toHaveBeenCalledTimes(1);
    expect(secondTask).toHaveBeenCalledTimes(1);
});