import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetGuildMembershipsComposerType = object;

/** Answered by `GuildMembershipsMessage`. */
export class GetGuildMembershipsComposer implements IOutgoingPacket<GetGuildMembershipsComposerType> {
    public constructor(private params: GetGuildMembershipsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
        ];
    }
}
