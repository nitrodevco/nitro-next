import { IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { ISharedVariableList } from './ISharedVariableList';
import { SharedVariableParser } from './SharedVariableParser';

export const SharedVariableListParser = (wrapper: IMessageDataWrapper): ISharedVariableList => {
    const sharedVariables = ParseArray(wrapper, SharedVariableParser);

    return { sharedVariables, variables: sharedVariables.map(sharedVariable => sharedVariable.wiredVariable) };
};
