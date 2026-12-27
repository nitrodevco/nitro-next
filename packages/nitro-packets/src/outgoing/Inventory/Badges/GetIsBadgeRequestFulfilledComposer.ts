// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetIsBadgeRequestFulfilledComposerType = {
    requestCode: string;
};

/** Whether the badge the request code gives has been given. */
export class GetIsBadgeRequestFulfilledComposer implements IOutgoingPacket<GetIsBadgeRequestFulfilledComposerType> {
    public constructor(private params: GetIsBadgeRequestFulfilledComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.requestCode,
        ];
    }
}
