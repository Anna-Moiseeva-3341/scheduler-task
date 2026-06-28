const LOG_LEVELS = {
    trace: 0,
    debug: 1,
    info: 2,
    warn: 3,
    error: 4
} as const;

type LogLevel = keyof typeof LOG_LEVELS;
type LogMethod = (message?: unknown, ...optionalParams: unknown[]) => void;
type LogTransport = Partial<Record<LogLevel | 'log', LogMethod>>;

interface LogOptions {
    reqId?: string | number;
}

class Logger {
    private appName: string;
    private transport: LogTransport;
    private activeLevel: number;

    constructor(appName: string, transport: LogTransport = console, activeLevel: LogLevel = 'info') {
        this.appName = appName;
        this.transport = transport;
        this.activeLevel = LOG_LEVELS[activeLevel] ?? LOG_LEVELS.info;
    }

    log(levelName: LogLevel, message: string, options: LogOptions = {}): void {
        if (LOG_LEVELS[levelName] < this.activeLevel) {
            return;
        }

        const timestamp = new Date().toISOString();
        const reqId = options.reqId ? `[req: ${options.reqId}] ` : '';
        const formattedMsg = `[${timestamp}] [${levelName.toUpperCase()}] [${this.appName}] ${reqId}${message}`;
        const logMethod = this.transport[levelName];

        if (typeof logMethod === 'function') {
            logMethod.call(this.transport, formattedMsg);
        } else if (typeof this.transport.log === 'function') {
            this.transport.log(formattedMsg);
        }
    }

    trace(message: string, options?: LogOptions): void { this.log('trace', message, options); }
    debug(message: string, options?: LogOptions): void { this.log('debug', message, options); }
    info(message: string, options?: LogOptions): void { this.log('info', message, options); }
    warn(message: string, options?: LogOptions): void { this.log('warn', message, options); }
    error(message: string, errObj: unknown = null, options: LogOptions = {}): void {
        let finalMsg = message;
        if (errObj instanceof Error) {
            finalMsg += ` ${errObj.message}`;
        }

        this.log('error', finalMsg, options);
    }
}

export = Logger;