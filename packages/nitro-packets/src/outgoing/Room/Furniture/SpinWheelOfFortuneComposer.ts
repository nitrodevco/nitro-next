import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type SpinWheelOfFortuneComposerType = {
    objectId: number;
};

export class SpinWheelOfFortuneComposer implements IOutgoingPacket<SpinWheelOfFortuneComposerType> {
    public constructor(private params: SpinWheelOfFortuneComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
        ];
    }
}
