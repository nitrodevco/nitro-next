// Body filled by hand: the packet sync must not replace it.
// The body: a count, then each task.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { DailyTaskInfoParser, IDailyTaskInfo } from '../Data/DailyTaskInfoParser';

export type DailyTasksTasksAddedMessageType = {
    tasks: IDailyTaskInfo[];
};

export class DailyTasksTasksAddedMessage implements IIncomingPacket<DailyTasksTasksAddedMessageType> {
    public parse(wrapper: IMessageDataWrapper): DailyTasksTasksAddedMessageType {
        const tasks: IDailyTaskInfo[] = [];

        let count = wrapper.readInt();

        while (count > 0) {
            tasks.push(DailyTaskInfoParser(wrapper));

            count--;
        }

        return { tasks };
    }
}
