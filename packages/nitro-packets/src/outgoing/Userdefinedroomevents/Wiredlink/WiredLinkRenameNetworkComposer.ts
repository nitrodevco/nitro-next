import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WiredLinkRenameNetworkComposerType = {
    furniId: number;
    networkId: string;
    name: string;
};

export class WiredLinkRenameNetworkComposer implements IOutgoingPacket<WiredLinkRenameNetworkComposerType> {
    public constructor(private params: WiredLinkRenameNetworkComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.furniId,
            this.params.networkId,
            this.params.name,
        ];
    }
}
