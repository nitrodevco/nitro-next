// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** One of the user's reserved names: a name they once had, which nobody else may take. */
export interface IReservedName {
    /** What `ReleaseReservedNameComposer` sends to give the name up. */
    id: number;
    name: string;
}

/**
 * The user's reserved names (a count, then each one's id and name), which the server pushes to a
 * client that announced `paid_name_change`, and again after a release. The header is the port's own
 * (7731).
 */
export type ReservedNamesMessageType = {
    reservedNames: IReservedName[];
};

export class ReservedNamesMessage implements IIncomingPacket<ReservedNamesMessageType> {
    public parse(wrapper: IMessageDataWrapper): ReservedNamesMessageType {
        const reservedNames: IReservedName[] = [];

        let count = wrapper.readInt();

        while (count > 0) {
            reservedNames.push({
                id: wrapper.readInt(),
                name: wrapper.readString(),
            });

            count--;
        }

        return { reservedNames };
    }
}
