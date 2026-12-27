// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IWiredLogPage } from './Data/IWiredLogPage';
import { WiredLogPageParser } from './Data/WiredLogPageParser';

export type WiredRoomLogsMessageType = {
    page: IWiredLogPage;
};

/** The answer to `WiredGetRoomLogsComposer`. */
export class WiredRoomLogsMessage implements IIncomingPacket<WiredRoomLogsMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredRoomLogsMessageType {
        const page = WiredLogPageParser(wrapper);

        return { page };
    }
}
