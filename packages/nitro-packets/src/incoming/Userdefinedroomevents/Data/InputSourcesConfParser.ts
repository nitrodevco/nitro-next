// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper, ParseArray, ParseInts } from '@nitrodevco/nitro-api';

import { IInputSourcesConf } from './IInputSourcesConf';

const readAllowedSources = (wrapper: IMessageDataWrapper): number[][] => ParseArray(wrapper, ParseInts);
const readDefaultSources = (wrapper: IMessageDataWrapper): number[] => ParseInts(wrapper);

export const InputSourcesConfParser = (wrapper: IMessageDataWrapper): IInputSourcesConf => {
    return {
        allowedFurniSources: readAllowedSources(wrapper),
        allowedUserSources: readAllowedSources(wrapper),
        defaultFurniSources: readDefaultSources(wrapper),
        defaultUserSources: readDefaultSources(wrapper),
    };
};
