import Logger from '../src/logger';

type LogMethodName = 'log' | 'trace' | 'debug' | 'info' | 'warn' | 'error';
type MockLogMethod = jest.Mock<void, [message?: unknown, ...optionalParams: unknown[]]>;
type MockTransport = {
    [methodName in LogMethodName]?: MockLogMethod;
};

function createMockLogMethod(): MockLogMethod {
    return jest.fn<void, [message?: unknown, ...optionalParams: unknown[]]>();
}

test('no log messages lower than activeLevel', () => {
    const trace = createMockLogMethod();
    const log = createMockLogMethod();
    const logger = new Logger('TestApp', { trace, log }, 'info');

    logger.trace('This message should not be shown');

    expect(trace).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
});

test('correct log message format', () => {
    const info = createMockLogMethod();
    const logger = new Logger('TestApp', { info }, 'info');

    logger.info('Hello', { reqId: '177' });

    const receivedMsg = info.mock.calls[0]?.[0];
    const logPattern = /^\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\] \[INFO\] \[TestApp\] \[req: 177\] Hello$/;

    expect(info).toHaveBeenCalledTimes(1);
    expect(receivedMsg).toEqual(expect.stringMatching(logPattern));
});

test('fallback to transport.log if method does not exist', () => {
    const log = createMockLogMethod();
    const logger = new Logger('TestApp', { log }, 'info');

    logger.info('Hello');

    expect(log).toHaveBeenCalledWith(expect.stringContaining('Hello'));
});

test('correct work with trace, debug, warn', () => {
    const trace = createMockLogMethod();
    const debug = createMockLogMethod();
    const warn = createMockLogMethod();
    const logger = new Logger('TestApp', { trace, debug, warn }, 'trace');

    logger.trace('Message1');
    logger.debug('Message2');
    logger.warn('Message3');

    expect(trace).toHaveBeenCalled();
    expect(debug).toHaveBeenCalled();
    expect(warn).toHaveBeenCalled();
});

test('error message with err object', () => {
    const error = createMockLogMethod();
    const logger = new Logger('TestApp', { error }, 'info');
    const someErr = new Error('Fail');

    logger.error('Fatal', someErr);

    expect(error).toHaveBeenCalledWith(expect.stringContaining('Fatal Fail'));
});

test('error message with no err object', () => {
    const error = createMockLogMethod();
    const logger = new Logger('TestApp', { error }, 'info');

    logger.error('Message');

    expect(error).toHaveBeenCalledWith(expect.stringContaining('Message'));
});