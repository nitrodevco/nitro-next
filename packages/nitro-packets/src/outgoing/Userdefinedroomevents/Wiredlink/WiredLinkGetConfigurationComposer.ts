import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WiredLinkGetConfigurationComposerType = {
    furniId: number;
};

export class WiredLinkGetConfigurationComposer implements IOutgoingPacket<WiredLinkGetConfigurationComposerType> {
    public constructor(private params: WiredLinkGetConfigurationComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.furniId,
        ];
    }
}
