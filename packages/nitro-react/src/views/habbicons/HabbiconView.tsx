/**
 * The habbicon hub (`HabbiconView`, `habbicon_view.xml`): the album header, three tabs, and the item
 * popup over all of it.
 *
 * A change naming a habbicon refreshes the album in place; a habbicon whose set is not shown yet
 * rebuilds the whole album. Other changes rebuild it only while it has no sets, and otherwise
 * refresh the progress, so the rail keeps the sets it was built with. Flash patched only the changed
 * parts, while every part is drawn from the current data here; the two agree once each change is
 * applied.
 *
 * The store keeps the tab and set. Opening the hub again starts from a whole rebuild.
 */
import { GetRenderer } from '@nitrodevco/nitro-renderer';
import { Container as PixiContainer, FederatedPointerEvent } from 'pixi.js';
import { useEffect, useRef, useState } from 'react';

import { claimHabbicon, favoriteHabbicon, getHabbiconInfo, openHabbiconPurchaseConfirmation, unfavoriteHabbicon } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { buildHabbiconAlbum, findHabbiconEntryByHabbiconId, findHabbiconSetByCollectionId, getHabbiconAlbumProgressRatio, HabbiconAlbumModel, HabbiconEntryModel, HabbiconPopupMode, HabbiconPopupModeName, HabbiconSetModel, HabbiconTabMode, HabbiconTabModeName, hasHabbiconPrice, resolveHabbiconPopupMode, useHabbiconHubActions, useHabbiconsStore } from '#base/context/habbicons';
import { useConfigData, useTranslation } from '#base/context/system';
import { Box, ClientPointToStage, getGlobalRect, TemplateRect, TemplateWindow, useTemplateFrame } from '#base/theme';

import { arrangeHabbiconTrayGroups, habbiconCollectionTrayBindings } from './habbiconCollectionTrayBindings';
import { arrangeHabbiconPopupPrice, habbiconPopupBindings, placeHabbiconPopup } from './habbiconPopupBindings';
import { HabbiconProgressBarView } from './HabbiconProgressBarView';
import { arrangeHabbiconRewardPrice, habbiconSetPageBindings } from './habbiconSetPageBindings';
import { habbiconSetRailItems } from './habbiconSetRailItems';
import { HABBICON_VIEW_TEMPLATE, hideHabbiconProgressBar } from './habbiconTemplate';

/** The popup ignores presses for this long after it opened, in milliseconds. */
const POPUP_PRESS_GRACE_MS = 75;

interface HabbiconPopupState {
    /** The active tile's entry id. */
    tileId: string;
    /** The tile's own window, to test whether a press is outside it. */
    tileNode: PixiContainer;
    /** The tile's rect relative to the popup layer, when it was clicked. */
    tile: { x: number; y: number; width: number; height: number };
    /** When it was shown, on `performance.now()`'s clock. */
    shownAt: number;
}

/** The entry a tile shows, by its id: a set's habbicons, then its reward. */
const findEntryById = (album: HabbiconAlbumModel, id: string): HabbiconEntryModel | undefined => {
    for (const set of album.sets) {
        const entry = set.habbicons.find(habbicon => habbicon.id === id) ?? ((set.rewardHabbicon?.id === id) ? set.rewardHabbicon : undefined);

        if (entry) return entry;
    }

    return undefined;
};

const contains = (rect: { x: number; y: number; width: number; height: number }, point: { x: number; y: number }) => (point.x >= rect.x) && (point.y >= rect.y) && (point.x < (rect.x + rect.width)) && (point.y < (rect.y + rect.height));

export const HabbiconView = ({ onClose }: { onClose: () => void }) => {
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const config = useConfigData();
    const tab = useHabbiconsStore(x => x.hubTab);
    const collectionId = useHabbiconsStore(x => x.hubCollectionId);
    const collections = useHabbiconsStore(x => x.shopCollections);
    const nameKeys = useHabbiconsStore(x => x.nameKeys);
    const collectionIcons = useHabbiconsStore(x => x.collectionIcons);
    const previews = useHabbiconsStore(x => x.previews);
    const lockedPreviews = useHabbiconsStore(x => x.lockedPreviews);
    const change = useHabbiconsStore(x => x.change);
    const { setHubTab, setHubCollectionId } = useHabbiconHubActions();
    const frame = useTemplateFrame({ id: 'HabbiconHub', centered: true, onClose });
    const album = buildHabbiconAlbum(collections, { nameKeys, collectionIcons, localize: (key, fallback) => t(key, fallback) });

    // The sets the rail was built with, and how many times it was built.
    const [ railCollectionIds, setRailCollectionIds ] = useState(() => album.sets.map(set => set.collectionId));
    const [ albumRevision, setAlbumRevision ] = useState(0);
    const [ seenChangeSeq, setSeenChangeSeq ] = useState(change.seq);
    const [ trayRevision, setTrayRevision ] = useState(0);
    const [ popup, setPopup ] = useState<HabbiconPopupState | undefined>(undefined);
    // The tile and the rail row under the pointer.
    const [ hoveredTileId, setHoveredTileId ] = useState<string | undefined>(undefined);
    const [ hoveredCollectionId, setHoveredCollectionId ] = useState(0);
    // The popup layer's origin, and the popup's rect in it as `positionPopup` placed it.
    const [ layerNode, setLayerNode ] = useState<PixiContainer | null>(null);
    const popupRectRef = useRef<TemplateRect | undefined>(undefined);

    if (change.seq !== seenChangeSeq) {
        setSeenChangeSeq(change.seq);

        if (change.type !== 'recent') {
            const railKnows = (id: number) => railCollectionIds.includes(id);
            let wholeRefresh = false;

            if (change.habbiconId > 0) {
                const entry = findHabbiconEntryByHabbiconId(album, change.habbiconId);
                const changedSet = ((change.collectionId > 0) ? findHabbiconSetByCollectionId(album, change.collectionId) : undefined)
                    ?? (entry ? findHabbiconSetByCollectionId(album, entry.collectionId) : undefined);

                if (!changedSet || !railKnows(changedSet.collectionId)) {
                    wholeRefresh = true;
                } else if (tab !== HabbiconTabMode.ALL_SETS) {
                    setPopup(undefined);
                    setTrayRevision(revision => revision + 1);
                }
            } else if (!railCollectionIds.length) {
                wholeRefresh = true;
            }

            if (wholeRefresh) {
                setPopup(undefined);
                setRailCollectionIds(album.sets.map(set => set.collectionId));
                setAlbumRevision(revision => revision + 1);
                setTrayRevision(revision => revision + 1);
            }
        }
    }

    const railSets = railCollectionIds.map(id => findHabbiconSetByCollectionId(album, id)).filter((set): set is HabbiconSetModel => !!set);
    const selectedSet = railSets.find(set => set.collectionId === collectionId) ?? railSets[0];
    const popupEntry = popup ? findEntryById(album, popup.tileId) : undefined;

    const hidePopup = () => setPopup(undefined);

    // A press outside the popup and its tile, or any wheel, hides it.
    useEffect(() => {
        if (!popup) return;

        const onPointerDown = (event: PointerEvent) => {
            const canvas = GetRenderer().canvas;

            if (!canvas || (performance.now() <= (popup.shownAt + POPUP_PRESS_GRACE_MS))) return;

            const point = ClientPointToStage(canvas, event.clientX, event.clientY);
            const popupRect = popupRectRef.current;

            if (layerNode && !layerNode.destroyed && popupRect) {
                const origin = getGlobalRect(layerNode);

                if (contains({ ...popupRect, x: origin.x + popupRect.x, y: origin.y + popupRect.y }, point)) return;
            }

            if (!popup.tileNode.destroyed && contains(getGlobalRect(popup.tileNode), point)) return;

            setPopup(undefined);
        };
        const onWheel = () => setPopup(undefined);

        window.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('wheel', onWheel, { capture: true });

        return () => {
            window.removeEventListener('pointerdown', onPointerDown);
            window.removeEventListener('wheel', onWheel, { capture: true });
        };
    }, [ popup, layerNode ]);

    const onTileClick = (entry: HabbiconEntryModel, event: FederatedPointerEvent) => {
        const tileNode = event.currentTarget;

        if (!layerNode) return;

        if (!entry.isReward && !entry.owned && !entry.claimable) getHabbiconInfo(send, entry.habbiconId);

        const tileRect = getGlobalRect(tileNode);
        const layerRect = getGlobalRect(layerNode);

        setPopup({ tileId: entry.id, tileNode, tile: { x: tileRect.x - layerRect.x, y: tileRect.y - layerRect.y, width: tileRect.width, height: tileRect.height }, shownAt: event.timeStamp });
    };

    const onTileHover = (entry: HabbiconEntryModel, hovered: boolean) => setHoveredTileId(current => (hovered ? entry.id : ((current === entry.id) ? undefined : current)));

    const onPopupAction = (entry: HabbiconEntryModel, mode: HabbiconPopupModeName) => {
        switch (mode) {
            case HabbiconPopupMode.CLAIM:
                if (entry.claimable) claimHabbicon(send, entry.habbiconId);
                break;
            case HabbiconPopupMode.ADD_FAVORITE:
                if (entry.owned) favoriteHabbicon(send, entry.habbiconId);
                break;
            case HabbiconPopupMode.REMOVE_FAVORITE:
                if (entry.favorite) unfavoriteHabbicon(send, entry.habbiconId);
                break;
        }
    };

    const onPopupBuy = (entry: HabbiconEntryModel) => {
        if (!entry.purchasable || !hasHabbiconPrice(entry)) return;

        openHabbiconPurchaseConfirmation(entry);
        hidePopup();
    };

    /** The same tab again does nothing. */
    const selectTab = (next: HabbiconTabModeName) => {
        if (next === tab) return;

        setHubTab(next);
        hidePopup();
        setTrayRevision(revision => revision + 1);
    };

    const selectSet = (set: HabbiconSetModel) => {
        setHubCollectionId(set.collectionId);
        hidePopup();
    };

    const allSets = (tab === HabbiconTabMode.ALL_SETS);
    const popupMode = resolveHabbiconPopupMode(popupEntry);
    const tileCallbacks = { activeTileId: popup?.tileId, hoveredTileId, onTileClick, onTileHover };

    return (
        <TemplateWindow
            id={HABBICON_VIEW_TEMPLATE}
            frame={frame}
            bindings={{
                owned_habbicons_value: { caption: String(album.stats.ownedHabbicons) },
                sets_completed_value: { caption: String(album.stats.completedSets) },
                album_progress_bar: {
                    children: (
                        <HabbiconProgressBarView
                            part="album_progress_bar"
                            ratio={getHabbiconAlbumProgressRatio(album.stats)}
                            animate
                            resetKey={String(albumRevision)}
                        />
                    ),
                },
                ...hideHabbiconProgressBar('album_progress_bar'),
                album_progress_text: { caption: t('habbicon_book.album_progress.count', '', { collected: String(album.stats.collected), total: String(album.stats.total) }) },
                tab_all_sets: { selected: allSets, onPointerTap: () => selectTab(HabbiconTabMode.ALL_SETS) },
                tab_owned: { selected: tab === HabbiconTabMode.OWNED, onPointerTap: () => selectTab(HabbiconTabMode.OWNED) },
                tab_favourited: { selected: tab === HabbiconTabMode.FAVOURITED, onPointerTap: () => selectTab(HabbiconTabMode.FAVOURITED) },
                all_sets_container: { visible: allSets },
                tray_container: { visible: !allSets },
                ...(allSets && {
                    set_rail_list: {
                        items: habbiconSetRailItems({
                            sets: railSets,
                            activeCollectionId: selectedSet?.collectionId ?? 0,
                            hoveredCollectionId,
                            previews,
                            animate: true,
                            resetKey: String(albumRevision),
                            onSelect: selectSet,
                            onHover: (set, hovered) => setHoveredCollectionId(current => (hovered ? set.collectionId : ((current === set.collectionId) ? 0 : current))),
                        }),
                    },
                    ...habbiconSetPageBindings({
                        set: selectedSet,
                        t,
                        send,
                        config,
                        previews,
                        lockedPreviews,
                        animate: true,
                        resetKey: `${albumRevision}:${selectedSet?.collectionId ?? 0}`,
                        ...tileCallbacks,
                    }),
                }),
                ...(!allSets && habbiconCollectionTrayBindings({
                    tab,
                    groups: (tab === HabbiconTabMode.FAVOURITED) ? album.favouriteGroups : album.ownedGroups,
                    t,
                    previews,
                    lockedPreviews,
                    resetKey: `${tab}:${trayRevision}`,
                    ...tileCallbacks,
                })),
                habbicon_popup_layer: {
                    children: (
                        <Box
                            ref={setLayerNode}
                            pointerTransparent
                            layout={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0 }}
                        />
                    ),
                },
                ...habbiconPopupBindings({
                    entry: popupEntry,
                    mode: popupMode,
                    t,
                    config,
                    onAction: onPopupAction,
                    onBuy: onPopupBuy,
                }),
            }}
            arrange={(windows) => {
                arrangeHabbiconTrayGroups(windows);

                if (allSets) arrangeHabbiconRewardPrice(windows, selectedSet, config);

                // The price is laid out before the popup is placed.
                if (popupEntry && (popupMode === HabbiconPopupMode.PURCHASE)) arrangeHabbiconPopupPrice(windows, popupEntry, config);

                popupRectRef.current = (popup && popupEntry) ? placeHabbiconPopup(windows, popup.tile) : undefined;
            }}
        />
    );
};
