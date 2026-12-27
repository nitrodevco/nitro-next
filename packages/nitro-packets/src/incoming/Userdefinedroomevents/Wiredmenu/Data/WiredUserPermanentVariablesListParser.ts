// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { IWiredUserPermanentVariablesList } from './IWiredUserPermanentVariablesList';
import { WiredVariableStorageParameterParser } from './WiredVariableStorageParameterParser';

export const WiredUserPermanentVariablesListParser = (wrapper: IMessageDataWrapper): IWiredUserPermanentVariablesList => {
    const entityType = wrapper.readInt();
    const entityId = wrapper.readInt();
    const entityName = wrapper.readString();
    const entityFigure = wrapper.readString();
    const list: IWiredUserPermanentVariablesList = { entityType, entityId, entityName, entityFigure, variableStorage: [] };

    if (entityType !== 1) {
        list.ownerId = wrapper.readInt();
        list.ownerName = wrapper.readString();
        list.ownerFigure = wrapper.readString();
    }

    list.variableStorage = ParseArray(wrapper, wrapper => WiredVariableStorageParameterParser(wrapper, true));

    return list;
};
