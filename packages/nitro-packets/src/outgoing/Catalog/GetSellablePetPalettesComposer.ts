// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetSellablePetPalettesComposerType = {
    /** The pet offer's localization id (`a0 pet<type>`), which the answer names again. */
    productCode: string;
};

/** Answered by `SellablePetPalettesMessage`. */
export class GetSellablePetPalettesComposer implements IOutgoingPacket<GetSellablePetPalettesComposerType> {
    public constructor(private params: GetSellablePetPalettesComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.productCode,
        ];
    }
}
