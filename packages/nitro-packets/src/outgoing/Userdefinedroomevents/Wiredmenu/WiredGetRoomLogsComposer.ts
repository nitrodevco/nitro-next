// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WiredGetRoomLogsComposerType = {
    /** 1-based. */
    page: number;
    /** Flash sends `WiredRoomLogsConfig.PAGE_SIZE`, 50. */
    pageSize: number;
    /** `IWiredLogEntry.logLevel` to narrow to, -1 for all. */
    logLevelFilter: number;
    /** `IWiredLogEntry.logSource` to narrow to, -1 for all. */
    logSourceFilter: number;
    /** Text to search the messages for; empty for none. */
    query: string;
};

/** Answered by `WiredRoomLogsMessage`. The level is passed before the source. */
export class WiredGetRoomLogsComposer implements IOutgoingPacket<WiredGetRoomLogsComposerType> {
    public constructor(private params: WiredGetRoomLogsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.page,
            this.params.pageSize,
            this.params.logLevelFilter,
            this.params.logSourceFilter,
            this.params.query,
        ];
    }
}
