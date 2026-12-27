import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type SetFurnitureLabelDataComposerType = {
    furnitureId: number;
    text: string;
};

/** A label's text, sent when the bubble closes or loses focus with new text. */
export class SetFurnitureLabelDataComposer implements IOutgoingPacket<SetFurnitureLabelDataComposerType> {
    public constructor(private params: SetFurnitureLabelDataComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [ this.params.furnitureId, this.params.text ];
    }
}
