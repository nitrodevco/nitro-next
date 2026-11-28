import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { ClientCapability, hasClientCapability } from '../../../../ClientCapabilities';

/** One of the dimmer's saved moods: its colour, how bright, and which effect it lights the room with. */
export interface IRoomDimmerPreset {
    id: number;
    type: number;
    /** Already parsed out of the `#RRGGBB` the server sends. */
    color: number;
    light: number;
    /**
     * Build 116's "keep furniture lights unchanged": the room is coloured without its lights. The
     * server sends it only to a client that announced `room_dimmer_lights`; false otherwise.
     */
    keepLights: boolean;
}

export const RoomDimmerPresetParser = (wrapper: IMessageDataWrapper): IRoomDimmerPreset => {
    const id = wrapper.readInt();
    const type = wrapper.readInt();
    const color = parseInt(wrapper.readString().substring(1), 16);
    const light = wrapper.readInt();
    const keepLights = hasClientCapability(ClientCapability.RoomDimmerLights) ? wrapper.readBoolean() : false;

    return { id, type, color, light, keepLights };
};
