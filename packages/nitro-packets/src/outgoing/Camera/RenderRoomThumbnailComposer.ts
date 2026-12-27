// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** The room's render data, zlib-deflated and sent as one byte array: its length, then its bytes. */
export type RenderRoomThumbnailComposerType = {
    data: Uint8Array;
};

export class RenderRoomThumbnailComposer implements IOutgoingPacket<RenderRoomThumbnailComposerType> {
    public constructor(private params: RenderRoomThumbnailComposerType) { }

    public compose(): (number | string | boolean | ArrayBuffer)[] {
        const { data } = this.params;

        return [
            data.byteLength,
            data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer,
        ];
    }
}
