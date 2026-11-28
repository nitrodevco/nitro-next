// Body filled by hand from build 116's parser - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** One of the user's reserved names: a name they once had, which nobody else may take. */
export interface IReservedName {
    /** `unk_0925df`: what `ReleaseReservedNameComposer` sends to give the name up. */
    id: number;
    /** `unk_8586ab`. */
    name: string;
}

/**
 * Build 116's `UnknownMessageEvent_11f9f7` (parser `UnknownClass_a29cf7`): the user's reserved
 * names - a count, then each one's id and name - which the server pushes to a client that announced
 * `paid_name_change`, and again after a release. Its one listener is the paid name change controller
 * (`UnknownClass_865deb`). The header is the port's own (7731).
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
