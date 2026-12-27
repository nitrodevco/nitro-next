// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetIgnoredUsersComposerType = object;

export class GetIgnoredUsersComposer implements IOutgoingPacket<GetIgnoredUsersComposerType> {
    public constructor(private params: GetIgnoredUsersComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [

        ];
    }
}
