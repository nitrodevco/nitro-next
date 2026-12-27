// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { ObjectIdAndValuePairParser } from '../../Data/ObjectIdAndValuePairParser';
import { IVariableInfoAndHolders } from './IVariableInfoAndHolders';
import { WiredVariableParser } from './WiredVariableParser';

export const VariableInfoAndHoldersParser = (wrapper: IMessageDataWrapper): IVariableInfoAndHolders => {
    return {
        variable: WiredVariableParser(wrapper),
        holders: ParseArray(wrapper, ObjectIdAndValuePairParser),
    };
};
