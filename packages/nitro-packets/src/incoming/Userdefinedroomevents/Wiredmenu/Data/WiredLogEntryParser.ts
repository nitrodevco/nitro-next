import { IMessageDataWrapper, ReadLong } from '@nitrodevco/nitro-api';

import { IWiredLogEntry } from './IWiredLogEntry';

export const WiredLogEntryParser = (wrapper: IMessageDataWrapper): IWiredLogEntry => {
    return {
        id: ReadLong(wrapper),
        logLevel: wrapper.readByte(),
        logSource: wrapper.readByte(),
        logMessage: wrapper.readString(),
        timestamp: ReadLong(wrapper),
        timestampStr: wrapper.readString(),
    };
};
