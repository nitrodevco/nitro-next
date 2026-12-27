// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { ICompetitionRoomsData } from './ICompetitionRoomsData';

export const CompetitionRoomsDataParser = (wrapper: IMessageDataWrapper): ICompetitionRoomsData => {
    return {
        goalId: wrapper.readInt(),
        pageIndex: wrapper.readInt(),
        pageCount: wrapper.readInt(),
    };
};
