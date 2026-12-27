// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RequestABadgeComposerType = {
    requestCode: string;
};

/** The badge a request code stands for. */
export class RequestABadgeComposer implements IOutgoingPacket<RequestABadgeComposerType> {
    public constructor(private params: RequestABadgeComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.requestCode,
        ];
    }
}
