/**
 * `canPlaceWithBC` for a view outside the catalogue (the infostand's place more button). Flash asks
 * each time the stand updates; here it is asked again each second, as the membership counts down by
 * the clock, which also catches a change of the room's rights or users.
 */
import { CatalogTypeEnum } from '@nitrodevco/nitro-api';

import { canPlaceWithBuildersClub } from '#base/commands';
import { getCatalogStore } from '#base/context/catalog';

import { useSecondsClock } from '../useSecondsClock';

export const useCanPlaceWithBuildersClub = (): boolean => {
    const clockMs = useSecondsClock();

    return canPlaceWithBuildersClub(getCatalogStore(CatalogTypeEnum.BuildersClub), clockMs);
};
