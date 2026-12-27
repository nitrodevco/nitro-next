import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WiredLinkGetConnectionsComposerType = {
    furniId: number;
    networkId: string;
};

export class WiredLinkGetConnectionsComposer implements IOutgoingPacket<WiredLinkGetConnectionsComposerType> {
    public constructor(private params: WiredLinkGetConnectionsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.furniId,
            this.params.networkId,
        ];
    }
}
