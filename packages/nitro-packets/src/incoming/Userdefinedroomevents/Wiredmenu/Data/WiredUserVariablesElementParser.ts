// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IWiredUserVariablesElement } from './IWiredUserVariablesElement';
import { WiredVariableStorageParameterParser } from './WiredVariableStorageParameterParser';

export const WiredUserVariablesElementParser = (wrapper: IMessageDataWrapper): IWiredUserVariablesElement => {
    return {
        entityType: wrapper.readInt(),
        entityId: wrapper.readInt(),
        entityName: wrapper.readString(),
        storage: WiredVariableStorageParameterParser(wrapper),
    };
};
