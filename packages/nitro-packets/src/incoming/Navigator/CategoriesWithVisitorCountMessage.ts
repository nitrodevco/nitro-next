// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { CategoriesWithVisitorCountDataParser, ICategoriesWithVisitorCountData } from '../Data/CategoriesWithVisitorCountDataParser';

export type CategoriesWithVisitorCountMessageType = {
    data: ICategoriesWithVisitorCountData;
};

export class CategoriesWithVisitorCountMessage implements IIncomingPacket<CategoriesWithVisitorCountMessageType> {
    public parse(wrapper: IMessageDataWrapper): CategoriesWithVisitorCountMessageType {
        return { data: CategoriesWithVisitorCountDataParser(wrapper) };
    }
}
