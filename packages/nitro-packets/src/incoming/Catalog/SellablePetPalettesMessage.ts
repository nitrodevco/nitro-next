// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { ISellablePetPaletteData, SellablePetPaletteDataParser } from '../Data/SellablePetPaletteDataParser';

export type SellablePetPalettesMessageType = {
    /** The product code `GetSellablePetPalettesComposer` asked for. */
    productCode: string;
    sellablePalettes: ISellablePetPaletteData[];
};

/** The product code, then a count and one `SellablePetPaletteData` each. */
export class SellablePetPalettesMessage implements IIncomingPacket<SellablePetPalettesMessageType> {
    public parse(wrapper: IMessageDataWrapper): SellablePetPalettesMessageType {
        const productCode = wrapper.readString();
        const sellablePalettes = ParseArray(wrapper, SellablePetPaletteDataParser);

        return { productCode, sellablePalettes };
    }
}
