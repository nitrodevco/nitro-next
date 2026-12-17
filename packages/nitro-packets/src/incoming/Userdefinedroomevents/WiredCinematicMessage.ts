// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** `IWiredCinematicOperation.actionCode`: the code of the wired that sent it (`UnknownClass_e7d8b8`). */
export const WIRED_CINEMATIC_STOP = 70;
export const WIRED_CINEMATIC_SHAKE = 71;
export const WIRED_CINEMATIC_MOVE = 72;
export const WIRED_CINEMATIC_FOLLOW = 73;
export const WIRED_CINEMATIC_ZOOM = 74;
export const WIRED_CINEMATIC_FX = 75;
export const WIRED_CINEMATIC_CONTROL = 76;
export const WIRED_CINEMATIC_DARKNESS = 79;
export const WIRED_CINEMATIC_SPEECH = 80;
export const WIRED_CINEMATIC_CLOSE_SPEECH = 86;

export interface IWiredCinematicOperation {
    /** One of `WIRED_CINEMATIC_*`. */
    actionCode: number;
    /** What each means depends on the code; a missing one reads as 0. */
    params: number[];
    /** The line, for a speech alone. */
    text: string | null;
}

/**
 * Build 140's `UnknownMessageEvent_de22bc` (parser `UnknownClass_2ac562`): what the room's wired do
 * to the user's camera, in order. The header is the port's own (7780).
 */
export type WiredCinematicMessageType = {
    roomId: number;
    operations: IWiredCinematicOperation[];
};

export class WiredCinematicMessage implements IIncomingPacket<WiredCinematicMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredCinematicMessageType {
        const roomId = wrapper.readInt();
        const operations: IWiredCinematicOperation[] = [];

        let count = wrapper.readInt();

        while (count > 0) {
            const actionCode = wrapper.readInt();
            const params: number[] = [];

            let paramCount = wrapper.readInt();

            while (paramCount > 0) {
                params.push(wrapper.readInt());

                paramCount--;
            }

            operations.push({ actionCode, params, text: (actionCode === WIRED_CINEMATIC_SPEECH) ? wrapper.readString() : null });

            count--;
        }

        return { roomId, operations };
    }
}
