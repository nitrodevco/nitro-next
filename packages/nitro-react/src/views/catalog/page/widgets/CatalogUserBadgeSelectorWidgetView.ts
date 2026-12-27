import { StringDataType } from '@nitrodevco/nitro-api';
import { useEffect, useState } from 'react';

import { requestInventoryBadgesIfEmpty } from '#base/commands';
import { CatalogWidgetEventEnum } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { useInventoryStore } from '#base/context/inventory';
import { useBadgeImageUrl, useBadgePointLimits, useConfigValue, useTranslation } from '#base/context/system';
import { useCatalogWidgetEvent } from '#base/hooks';
import { useTemplateLibrary } from '#base/theme';
import { getBadgeDesc, getBadgeName } from '#base/utils';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { CATALOG_LIBRARY, catalogTemplateId } from '../catalogTemplates';
import { useCatalogWidgetView } from '../catalogWidgetView';

/** The layout each grid item is built from. */
const BADGE_GRID_ITEM_NAME = 'badgeGridItem';

/** Also `search_input`'s `max_chars`. */
const MAX_SEARCH_STRING_LENGTH = 40;

type Translate = (key: string, defaultValue?: string, replacements?: Record<string, string>) => string;

/** The code, name and description, lower-cased. */
const getBadgeSearchText = (t: Translate, code: string, pointLimits: Record<string, number>): string => `${code} ${getBadgeName(t, code)} ${getBadgeDesc(t, code, pointLimits)}`.toLowerCase();

/** The string array stuff data a badge display furni is previewed and bought with. */
const getPreviewerStuffData = (badgeCode: string) => {
    const stuffData = new StringDataType();

    stuffData.setValue([ '0', badgeCode, '', '' ]);

    return stuffData;
};

/**
 * The badge display page's badge picker (`UserBadgeSelectorCatalogWidget`). The grid lists the
 * user's badges, minus the hotel's `badge.display.excluded.badgeCodes`, and can be searched by code,
 * name or description. A search that hides the picked badge unpicks it.
 *
 * The picked badge's code becomes the purchase's extra parameter and the preview's stuff data. A
 * badge must be picked before anything can be bought.
 */
export const CatalogUserBadgeSelectorWidgetView = ({ page }: CatalogWidgetProps) => {
    const [ searchText, setSearchText ] = useState('');
    const [ selectedBadge, setSelectedBadge ] = useState<string | undefined>(undefined);
    const excludedBadges = useConfigValue<string>('badge.display.excluded.badgeCodes') ?? '';
    const badgeUrl = useBadgeImageUrl();
    const templates = useTemplateLibrary(CATALOG_LIBRARY);
    const badgeCodes = useInventoryStore(x => x.badgeCodes);
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const badgePointLimits = useBadgePointLimits();

    // The owned badges minus the excluded ones; a picked badge the user no longer owns is dropped
    // quietly.
    const excluded = excludedBadges.split(',');
    const ownedBadges = badgeCodes.filter(code => !excluded.includes(code));

    if ((selectedBadge !== undefined) && !ownedBadges.includes(selectedBadge)) setSelectedBadge(undefined);

    const currentBadge = ((selectedBadge !== undefined) && ownedBadges.includes(selectedBadge)) ? selectedBadge : undefined;
    const search = searchText.toLowerCase();
    const filteredBadges = (search === '') ? ownedBadges : ownedBadges.filter(code => getBadgeSearchText(t, code, badgePointLimits).includes(search));

    const dispatchBadge = (code: string) => {
        page.events.dispatchEvent({ type: CatalogWidgetEventEnum.SET_EXTRA_PARAMETER, parameter: code });
        page.dispatchWidgetEvent({ type: CatalogWidgetEventEnum.SET_PREVIEWER_STUFFDATA, stuffData: getPreviewerStuffData(code) });
    };

    /** A picked badge the search no longer shows is unpicked. */
    const applySearch = (text: string) => {
        const value = text.substring(0, MAX_SEARCH_STRING_LENGTH);
        const next = value.toLowerCase();

        setSearchText(value);

        if ((currentBadge === undefined) || (next === '') || getBadgeSearchText(t, currentBadge, badgePointLimits).includes(next)) return;

        setSelectedBadge(undefined);
        dispatchBadge('');
    };

    const selectBadge = (code: string) => {
        setSelectedBadge(code);
        dispatchBadge(code);
    };

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.WIDGETS_INITIALIZED, () => {
        if (!page.offers.length) return;

        page.events.dispatchEvent({ type: CatalogWidgetEventEnum.EXTRA_PARAM_REQUIRED_FOR_BUY });
        page.events.dispatchEvent({ type: CatalogWidgetEventEnum.SELECT_PRODUCT, offer: page.offers[0] });
    });

    // `getAllMyBadgeIds` asks the server for the list the first time it finds none.
    useEffect(() => {
        requestInventoryBadgesIfEmpty(send);
    }, []);

    const hasSearch = (searchText.length > 0);
    const gridItem = templates?.[catalogTemplateId(BADGE_GRID_ITEM_NAME)];

    useCatalogWidgetView({
        bindings: {
            search_input: {
                caption: searchText,
                onChange: applySearch,
                onKeyDown: (key) => {
                    if (key === 'Escape') applySearch('');
                },
            },
            search_placeholder: { visible: !hasSearch },
            cancel_search_btn: { visible: hasSearch, onPointerTap: () => applySearch('') },
            badgeGrid: {
                items: gridItem
                    ? filteredBadges.map(code => ({
                            key: code,
                            from: gridItem,
                            bindings: {
                                '': { onPointerTap: () => selectBadge(code) },
                                bg: { style: (code === currentBadge) ? '0' : '2' },
                                badgeWidget: { asset: badgeUrl(code) },
                            },
                        }))
                    : [],
            },
        },
    });

    return null;
};
