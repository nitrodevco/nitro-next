// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetGuildCreationInfoComposerType = object;

/** Opens the creation wizard; answered by `GuildCreationInfoMessage`. */
export class GetGuildCreationInfoComposer implements IOutgoingPacket<GetGuildCreationInfoComposerType> {
    public constructor(private params: GetGuildCreationInfoComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
        ];
    }
}
