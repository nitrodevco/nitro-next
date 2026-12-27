// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { CollectibleBaseItemParser, ICollectibleBaseItem } from './CollectibleBaseItemParser';

/** The `CollectibleBaseItem` an `NftClaim` gives, and the set it belongs to. */
export interface IClaimItem extends ICollectibleBaseItem {
    setId: string;
    defaultCollectionName: string;
}

export const ClaimItemParser = (wrapper: IMessageDataWrapper): IClaimItem => {
    const base = CollectibleBaseItemParser(wrapper);
    const setId = wrapper.readString();
    const defaultCollectionName = wrapper.readString();

    return { ...base, setId, defaultCollectionName };
};
