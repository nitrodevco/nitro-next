// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type UpdateGuildSettingsComposerType = {
    groupId: number;
    /** `GUILD_TYPE_*`. */
    guildType: number;
    /** `GUILD_RIGHTS_*`. */
    rightsLevel: number;
};

export class UpdateGuildSettingsComposer implements IOutgoingPacket<UpdateGuildSettingsComposerType> {
    public constructor(private params: UpdateGuildSettingsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
            this.params.guildType,
            this.params.rightsLevel,
        ];
    }
}
