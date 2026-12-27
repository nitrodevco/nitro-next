// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetExtendedProfileByNameComposerType = {
    userName: string;
};

export class GetExtendedProfileByNameComposer implements IOutgoingPacket<GetExtendedProfileByNameComposerType> {
    public constructor(private params: GetExtendedProfileByNameComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.userName,
        ];
    }
}
