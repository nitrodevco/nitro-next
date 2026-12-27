import { useState } from 'react';

import { CatalogWidgetEventEnum } from '#base/context/catalog';
import { useGroupBadgeImageUrl } from '#base/context/system';
import { useCatalogWidgetEvent } from '#base/hooks';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { useCatalogWidgetView } from '../catalogWidgetView';

/**
 * The picked group's badge (`GuildBadgeViewCatalogWidget`), taken from `GUILD_SELECTED`: the hotel's
 * group badge image (`badge.asset.group.url`), empty with no group picked.
 */
export const CatalogGuildBadgeViewWidgetView = ({ page }: CatalogWidgetProps) => {
    const [ badgeCode, setBadgeCode ] = useState('');
    const groupBadgeUrl = useGroupBadgeImageUrl();

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.GUILD_SELECTED, event => setBadgeCode(event.badgeCode));

    useCatalogWidgetView({
        template: 'guildBadgeViewWidget',
        bindings: {
            badge: { asset: (badgeCode.length > 0) ? groupBadgeUrl(badgeCode) : '' },
        },
    });

    return null;
};
