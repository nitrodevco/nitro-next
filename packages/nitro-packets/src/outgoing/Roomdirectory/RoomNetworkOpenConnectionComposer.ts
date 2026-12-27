// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * The connection a room network session opens with: the network, and the home room to go to there (0
 * for none).
 */
export type RoomNetworkOpenConnectionComposerType = {
    networkId: number;
    homeRoomId: number;
};

export class RoomNetworkOpenConnectionComposer implements IOutgoingPacket<RoomNetworkOpenConnectionComposerType> {
    public constructor(private params: RoomNetworkOpenConnectionComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.networkId,
            this.params.homeRoomId,
        ];
    }
}
