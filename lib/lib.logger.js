'use strict';
var Fs = require('fs');
var Path = require('path');
var Raumkernel = require('node-raumkernel');

const LEVELS = ["error", "warn", "info", "verbose", "debug", "silly"];
const COLORS = ["\x1b[31m", "\x1b[33m", "\x1b[32m", "\x1b[90m", "\x1b[90m", "\x1b[90m"];

// the logger which writes uncaught exceptions (there is only one handler for the process)
var exceptionLogger = null;

/**
 * Writes the log of the raumserver and the raumkernel to the console and to daily log files.
 *
 * node-raumkernel 1.2.22 wrote the log itself with winston. Since 1.2.23 its logger only emits a "log" event
 * and the application has to write the output, so the raumserver does that now. The winston output of 1.2.22
 * is switched off, so the log looks the same with every kernel version.
 */
module.exports = class Logger extends Raumkernel.Logger
{
    /**
     * @param {Number} the maximum log level which should be logged
     * @param {String} the folder for the log files. If it does not exist, no log files are written.
     * @param {Number} the number of days the log files are kept. Older files are deleted, 0 keeps all files.
     */
    constructor(_logLevel, _logPath = "", _logKeepDays = 7)
    {
        super(_logLevel, _logPath);
        this.logFolder = Logger.isFolder(_logPath) ? _logPath : "";
        this.logKeepDays = Number(_logKeepDays) > 0 ? Math.floor(Number(_logKeepDays)) : 0;
        this.logFileName = "";
        this.logFileStream = null;

        this.on("log", (_logData) => this.writeLog(_logData));

        // like winston did: write uncaught exceptions to the log and to 'exceptions.log' and keep running
        if(!exceptionLogger)
            process.on("uncaughtException", (_exception) => exceptionLogger.writeException(_exception));
        exceptionLogger = this;
    }

    /**
     * node-raumkernel 1.2.22 calls this in its constructor to set up winston. Newer versions do not have it.
     */
    initExternalLogger()
    {
    }

    static isFolder(_path)
    {
        try
        {
            return !!_path && Fs.statSync(_path).isDirectory();
        }
        catch(_exception)
        {
            return false;
        }
    }

    /**
     * writes one log entry to the console and to the log file of the day
     * @param {Object} the data of the "log" event: { logType, log, metadata }
     */
    writeLog(_logData)
    {
        if(!_logData.log)
            return;

        var level = LEVELS[_logData.logType] || "info";
        var text = level + ": " + _logData.log + Logger.formatMetadata(_logData.metadata);

        var stream = _logData.logType === 0 ? process.stderr : process.stdout;
        if(stream.isTTY)
            stream.write((COLORS[_logData.logType] || "") + level + "\x1b[39m" + text.substr(level.length) + "\n");
        else
            stream.write(text + "\n");

        this.writeLogFile(new Date().toISOString() + " - " + text + "\n");
    }

    /**
     * appends a line to 'app.<yyyy-mm-dd>.log' in the log folder and starts a new file every day (UTC like the timestamps)
     * @param {String} the line
     */
    writeLogFile(_line)
    {
        if(!this.logFolder)
            return;

        var fileName = Path.join(this.logFolder, "app." + _line.substr(0, 10) + ".log");
        if(fileName !== this.logFileName)
        {
            if(this.logFileStream)
                this.logFileStream.end();
            this.logFileName = fileName;
            this.logFileStream = Fs.createWriteStream(fileName, { flags: "a" });
            this.logFileStream.on("error", (_error) => {
                    // stop writing files instead of failing on every line
                    this.logFolder = "";
                    process.stderr.write("error: Log file '" + fileName + "' can't be written: " + _error.message + "\n");
                });
            this.removeOldLogFiles(_line.substr(0, 10));
        }
        this.logFileStream.write(_line);
    }

    /**
     * deletes the log files 'app.<yyyy-mm-dd>[-HHmm].log' which are older than the days to keep.
     * Called at the start and whenever a new day begins.
     * @param {String} the current day 'yyyy-mm-dd'
     */
    removeOldLogFiles(_today)
    {
        if(!this.logKeepDays)
            return;

        var oldestDay = new Date(Date.parse(_today) - this.logKeepDays * 86400000).toISOString().substr(0, 10);
        var logFolder = this.logFolder;
        Fs.readdir(logFolder, (_error, _files) => {
                if(_error)
                    return;
                _files.forEach((_file) => {
                        var match = /^app\.(\d{4}-\d{2}-\d{2})(-\d{4})?\.log$/.exec(_file);
                        if(match && match[1] < oldestDay)
                            Fs.unlink(Path.join(logFolder, _file), () => {});
                    });
            });
    }

    /**
     * writes an uncaught exception to the log and to 'exceptions.log' in the log folder
     * @param {Object} the exception
     */
    writeException(_exception)
    {
        var text = "uncaughtException: " + ((_exception && _exception.stack) || String(_exception));
        this.writeLog({ "logType" : 0, "log" : text, "metadata" : null });

        if(!this.logFolder)
            return;
        try
        {
            Fs.appendFileSync(Path.join(this.logFolder, "exceptions.log"), new Date().toISOString() + " - error: " + text + "\n");
        }
        catch(_error)
        {
            process.stderr.write("error: Can't write exceptions.log: " + _error.message + "\n");
        }
    }

    /**
     * formats the metadata of a log entry like winston did: ' key=value, key=value'
     * @param {Object} the metadata
     * @return {String} the formatted metadata with a leading space, or an empty string
     */
    static formatMetadata(_metadata)
    {
        if(_metadata === null || _metadata === undefined)
            return "";
        if(typeof _metadata !== "object")
            return " " + _metadata;

        var text = Logger.serialize(_metadata, "", []);
        return text ? " " + text : "";
    }

    static serialize(_value, _key, _parents)
    {
        if(_value === null || typeof _value !== "object")
            return _key ? _key + "=" + String(_value) : String(_value);
        if(_value instanceof Date)
            return _key ? _key + "=" + _value : String(_value);
        if(_parents.indexOf(_value) >= 0)
            return _key ? _key + "=[Circular]" : "[Circular]";

        var parents = _parents.concat([_value]);
        if(Array.isArray(_value))
            return (_key ? _key + "=" : "") + "[" + _value.map((_item) => Logger.serialize(_item, "", parents)).join(", ") + "]";

        // an error has its message and stack as own, but not enumerable properties
        var keys = _value instanceof Error ? ["message"].concat(Object.getOwnPropertyNames(_value).filter((_name) => _name !== "message")) : Object.keys(_value);
        return keys.map((_name) => Logger.serialize(_value[_name], _name, parents)).join(", ");
    }
};
