// Body filled by hand: the packet sync must not replace it.
// The body: no fields.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetDailyTasksComposerType = object;

export class GetDailyTasksComposer implements IOutgoingPacket<GetDailyTasksComposerType> {
    public constructor(private params: GetDailyTasksComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
        ];
    }
}
