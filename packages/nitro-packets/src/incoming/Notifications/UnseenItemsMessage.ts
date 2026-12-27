// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type UnseenItemsMessageType = {
    /**
     * The ids that became unseen, by unseen item category: 1 owned furni, 2 rented furni, 3 pets, 4
     * badges, 5 bots, 6 games, 7 collectibles, 8 habbicons. What arrives is added to what the client
     * already tracks.
     */
    items: Map<number, number[]>;
};

/** A count of categories, each a category id and a list of ints. */
export class UnseenItemsMessage implements IIncomingPacket<UnseenItemsMessageType> {
    public parse(wrapper: IMessageDataWrapper): UnseenItemsMessageType {
        const items = new Map<number, number[]>();
        const categoryCount = wrapper.readInt();

        for (let i = 0; i < categoryCount; i++) {
            const category = wrapper.readInt();
            const ids: number[] = [];
            const idCount = wrapper.readInt();

            for (let j = 0; j < idCount; j++) ids.push(wrapper.readInt());

            items.set(category, ids);
        }

        return { items };
    }
}
