// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetGuildEditorDataComposerType = object;

/** Asks for the badge parts and colour palettes, once per session. */
export class GetGuildEditorDataComposer implements IOutgoingPacket<GetGuildEditorDataComposerType> {
    public constructor(private params: GetGuildEditorDataComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
        ];
    }
}
