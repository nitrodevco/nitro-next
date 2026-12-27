// Body filled by hand: the packet sync must not replace it.
// The body: the task id, as an int.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ClaimDailyTaskComposerType = {
    taskId: number;
};

export class ClaimDailyTaskComposer implements IOutgoingPacket<ClaimDailyTaskComposerType> {
    public constructor(private params: ClaimDailyTaskComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.taskId,
        ];
    }
}
