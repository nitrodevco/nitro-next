// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** How long until a hotel-time string (`2026-09-17 15:00`). */
export type GetSecondsUntilComposerType = {
    timeStr: string;
};

export class GetSecondsUntilComposer implements IOutgoingPacket<GetSecondsUntilComposerType> {
    public constructor(private params: GetSecondsUntilComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.timeStr,
        ];
    }
}
