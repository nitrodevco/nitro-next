// Body filled by hand: the packet sync must not replace it.
/** One line of the room's wired log. */
export interface IWiredLogEntry {
    /** A long. */
    id: number;
    /** A byte; shown as `wiredmenu.logs_overview.log_level.<n>`. */
    logLevel: number;
    /** A byte; shown as `wiredmenu.logs_overview.log_source.<n>`. */
    logSource: number;
    logMessage: string;
    /** A long. */
    timestamp: number;
    timestampStr: string;
}
