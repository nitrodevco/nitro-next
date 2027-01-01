/**
 * The new navigator's window (`NavigatorView`, `navigator_frame_2_xml`). The result blocks, room
 * rows and tiles, quick links and tabs are clones of the layout's prototypes (`items` bindings).
 *
 * A room's info button toggles the room info bubble, and hovering a room moves an open one to it.
 * The window's place and size are the server's, so the frame keeps neither of its own; they are
 * reported for `useNavigatorWindowPreferencesSync` to send.
 */
import { IRoomInfo, ISearchResultList } from '@nitrodevco/nitro-packets';
import { FederatedPointerEvent } from 'pixi.js';
import { useEffect, useState } from 'react';

import { templateRootLook } from '#base/client-modules/templates/patches/patchedTemplate';
import { useTemplatePatchList } from '#base/client-modules/templates/patches/templatePatchStore';
import { addNavigatorSavedSearch, collapseNavigatorCategory, deleteNavigatorSavedSearch, expandNavigatorCategory, goBackNavigatorSearch, goToPrivateRoom, goToPromotedRoom, openClientLink, performNavigatorSavedSearch, performNavigatorSearch, refreshNavigatorSearch, requestRoomGroupDetails, setNavigatorViewMode, showMoreOfNavigatorBlock, trackRoomInfoOpened } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { NAVIGATOR_FILTER_TYPES, splitNavigatorFilter, useNavigatorActions, useNavigatorOpeningGeometry, useNavigatorStore } from '#base/context/navigator';
import { useConfigBoolean, useConfigValue, useGroupBadgeImageUrl, useTranslation, useWindowActions } from '#base/context/system';
import { PerkCodes, useOwnPerkAllowed, useOwnUserId } from '#base/context/user';
import { useWindowVisibility } from '#base/hooks';
import { getGlobalRect, layerFrameOverrides, LayoutWindow, TemplateBindings, TemplateItem, TemplateWindow, TemplateWindows, useFrameOverride } from '#base/theme';

import { isRepeatedEnter } from './navigatorEnterGuard';
import { isNavigatorPlacedByPlayer, navigatorFirstPosition, setNavigatorPlacedByPlayer } from './navigatorFirstPosition';
import { ALTERNATING_COLOR_MOD, ALTERNATING_COLOR_NONE, getModulatedBackgroundColor, getUserCountColor, ROW_BASE_COLOR } from './NavigatorRoomEntryUtils';
import { NavigatorRoomInfoPopup } from './NavigatorRoomInfoPopup';

/**
 * `x` / `y` are the screen point the bubble's pointer goes to. A click toggles the bubble; a hover
 * (`hover`) only moves one already up.
 */
export type NavigatorShowRoomInfo = (room: IRoomInfo, x: number, y: number, hover: boolean) => void;

const TEMPLATE = 'habbo-new-navigator/navigator_frame_2_xml';

const RESULTS_MODE_ROWS = 0;
const RESULTS_MODE_TILES = 1;
const TILES_PER_CONTAINER = 3;
const MARGIN_LAYOUT_CATEGORY_CONTAINER = 13;
/** `navigator_entry_row_container`'s height. */
const ROW_ENTRY_HEIGHT = 20;
/** The right pane's x while the left one is hidden, and the gap it keeps. */
const RIGHT_PANE_X_HIDDEN = 7;
const PANE_GAP = 7;
const STARTING_TAB_POSITION = 115;
/** The horizontal stretch flag, lifted off the right pane while the window narrows. */
const H_STRETCH = 128;
const PROMOTE_SEARCH_CODES = [ 'roomads_view', 'myworld_view' ];

/** Room ads and event categories show the ad's name. */
const isEventView = (searchCode: string) => searchCode === 'roomads_view' || searchCode === 'new_ads' || searchCode.startsWith('eventcategory__');

/** An open door has no icon. */
const DOOR_MODE_ASSETS: Record<number, string> = {
    1: 'habbo-window-manager-com-newnavigator_doormode_doorbell_small',
    2: 'habbo-window-manager-com-newnavigator_doormode_password_small',
    3: 'habbo-window-manager-com-newnavigator_doormode_invisible_small',
    // Friends only.
    7: 'habbo-window-manager-com-newnavigator_doormode_friends_small',
};

/** A `#rrggbb` colour as the number a binding's `color` takes. */
const colorNumber = (hex: string) => Number.parseInt(hex.slice(1), 16);

/** The first ancestor of `window` that the layout names `name`. */
const ancestorNamed = (window: LayoutWindow | undefined, name: string) => {
    for (let parent = window?.parent; parent; parent = parent.parent) {
        if (parent.element?.name === name) return parent;
    }

    return undefined;
};

/** The room the info bubble shows and where; `serial` counts each showing. */
interface RoomInfoBubble {
    room: IRoomInfo;
    x: number;
    y: number;
    serial: number;
}

export const NavigatorView = () => {
    const topLevelContexts = useNavigatorStore(x => x.topLevelContexts);
    const topLevelContext = useNavigatorStore(x => x.topLevelContext);
    const savedSearches = useNavigatorStore(x => x.savedSearches);
    const searchResult = useNavigatorStore(x => x.searchResult);
    const searchFilter = useNavigatorStore(x => x.searchFilter);
    const filterType = useNavigatorStore(x => x.filterType);
    const isSearching = useNavigatorStore(x => x.isSearching);
    const leftPaneHidden = useNavigatorStore(x => x.leftPaneHidden);
    const blocksOpen = useNavigatorStore(x => x.blocksOpen);
    const viewModes = useNavigatorStore(x => x.viewModes);
    const preferences = useNavigatorStore(x => x.preferences);
    const { setTopLevelContext, setLeftPaneHidden, collapseCategory, expandCategory, setViewMode, setSearchFilter, setFilterType, setWindowGeometry, setWindowPlacedByTheme } = useNavigatorActions();
    const canToggleView = useOwnPerkAllowed(PerkCodes.NavigatorRoomThumbnailCamera);
    const thumbnailUrlBase = useConfigValue<string>('navigator.thumbnail.url_base') ?? '';
    const imageLibraryUrl = useConfigValue<string>('image.library.url') ?? '';
    const thumbnailsInAmazon = useConfigBoolean('new.navigator.official.room.thumbnails.in.amazon');
    const groupBadgeUrl = useGroupBadgeImageUrl();
    const { hide } = useWindowVisibility('navigator');
    const { showWindow } = useWindowActions();
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const [ roomInfoBubble, setRoomInfoBubble ] = useState<RoomInfoBubble>();
    const [ roomInfoBubbleResults, setRoomInfoBubbleResults ] = useState(searchResult);
    const [ hoveredQuickLink, setHoveredQuickLink ] = useState<number>();
    // The field holds the placeholder until focused, and again once results come without a filter.
    const [ placeholderShown, setPlaceholderShown ] = useState(true);
    const [ placeholderResults, setPlaceholderResults ] = useState(searchResult);
    // Where the window was last, else where the preferences put it, or a theme's first place for a
    // player who has not dragged it (`navigatorFirstPosition`).
    const openingGeometry = useNavigatorOpeningGeometry();
    const openingHeight = openingGeometry?.height || preferences?.windowHeight;
    const ownUserId = useOwnUserId();
    const themePosition = layerFrameOverrides(useFrameOverride('navigator', undefined), templateRootLook(TEMPLATE, undefined, useTemplatePatchList()))?.position;
    // The frame's close and position, made once.
    const [ { frame, fromTheme } ] = useState(() => {
        const { position, fromTheme } = navigatorFirstPosition(openingGeometry, preferences, themePosition, isNavigatorPlacedByPlayer(ownUserId));

        return {
            fromTheme,
            frame: {
                id: 'navigator',
                defaultPosition: position,
                rememberPosition: false,
                themePosition: false,
                rememberSize: false,
                onPositionChange: (moved: { x: number; y: number }) => {
                    setNavigatorPlacedByPlayer(ownUserId);
                    setWindowGeometry(moved);
                },
                resizeDirection: 'y' as const,
                onClose: hide,
            },
        };
    });

    // The window's place until it is first dragged; its size comes from `arrange`.
    useEffect(() => {
        setWindowGeometry(frame.defaultPosition);
        // A theme's place is not the player's, so it is not sent until they move the window.
        setWindowPlacedByTheme(fromTheme);
    }, [ frame, fromTheme, setWindowGeometry, setWindowPlacedByTheme ]);

    // New results close the info bubble and put their filter in the field.
    if (roomInfoBubbleResults !== searchResult) {
        setRoomInfoBubbleResults(searchResult);
        setRoomInfoBubble(undefined);
    }

    if (placeholderResults !== searchResult) {
        setPlaceholderResults(searchResult);
        setPlaceholderShown(splitNavigatorFilter(searchResult?.filteringData ?? '').searchFilter === '');
    }

    const search = (searchCode: string, filteringData: string) => performNavigatorSearch(send, searchCode, filteringData);

    const showRoomInfo: NavigatorShowRoomInfo = (room, x, y, hover) => {
        if (roomInfoBubble && !hover) {
            setRoomInfoBubble(undefined);

            return;
        }

        if (!roomInfoBubble && hover) return;

        requestRoomGroupDetails(send, room.groupId);
        setRoomInfoBubble({ room, x, y, serial: (roomInfoBubble?.serial ?? 0) + 1 });
        trackRoomInfoOpened(send, room.roomId, room.name, !!roomInfoBubble);
    };

    const hideRoomInfo = () => setRoomInfoBubble(undefined);

    /** The bubble gets a point off the region's global rectangle. */
    const showRoomInfoFrom = (event: FederatedPointerEvent, room: IRoomInfo, hover: boolean, dx = 0, dy = 0) => {
        const rect = getGlobalRect(event.currentTarget);

        showRoomInfo(room, rect.x + rect.width + dx, rect.y + (rect.height / 2) + dy, hover);
    };

    /*
     * Asks for the room info with `roomForward` set and closes the navigator.
     * `registerNavigatorHandlers` then opens the flat connection, first showing the doorbell or
     * password popup for a locked room.
     */
    const enterRoom = (room: IRoomInfo) => {
        if (isRepeatedEnter(room.roomId)) return;

        goToPrivateRoom(send, room.roomId);
        hide();
    };

    const searchCodeOriginal = searchResult?.searchCodeOriginal ?? '';
    const blocks = searchResult?.blocks ?? [];
    const isOfficialView = searchCodeOriginal.includes('official_view');
    const showPromote = PROMOTE_SEARCH_CODES.includes(searchCodeOriginal);
    const eventView = isEventView(searchCodeOriginal);
    // The refresh button and the clear icon show while the results carry a filter.
    const showRefresh = splitNavigatorFilter(searchResult?.filteringData ?? '').searchFilter.length > 0;
    const filterPrefix = NAVIGATOR_FILTER_TYPES.find(x => x.type === filterType)?.prefix ?? '';

    /** What a row and a tile share. */
    const commonEntryBindings = (room: IRoomInfo, tile: boolean): TemplateBindings => ({
        room_usercount: { caption: String(room.population), setCaptionAfterBuild: true },
        room_name: { caption: eventView ? room.adName : room.name },
        go_to_room_region: {
            onPointerTap: () => enterRoom(room),
            // An open bubble follows the pointer.
            onPointerOver: event => showRoomInfoFrom(event, room, true, tile ? -6 : 20, tile ? 56 : 0),
        },
        info_popup_click_region: {
            onPointerTap: event => showRoomInfoFrom(event, room, false),
            onPointerOver: event => showRoomInfoFrom(event, room, true),
        },
        room_info_usercount_border: { color: colorNumber(getUserCountColor(room.population, room.playersMax)) },
        doormode_icon: { asset: DOOR_MODE_ASSETS[room.doorMode] ?? '' },
    });

    const rowItem = (room: IRoomInfo, alternatingColor: number): TemplateItem => ({
        key: String(room.roomId),
        from: 'navigator_entry_row_container',
        bindings: {
            ...commonEntryBindings(room, false),
            navigator_entry_row_container: { color: colorNumber(getModulatedBackgroundColor(alternatingColor, ROW_BASE_COLOR)) },
            grouphome_icon: { visible: room.groupBadge !== '' },
        },
    });

    const tileItem = (room: IRoomInfo): TemplateItem => {
        const officialBase = thumbnailsInAmazon ? thumbnailUrlBase : imageLibraryUrl;

        return {
            key: String(room.roomId),
            from: 'navigator_entry_tile',
            bindings: {
                ...commonEntryBindings(room, true),
                room_group_badge: room.groupBadge !== '' ? { visible: true, asset: groupBadgeUrl(room.groupBadge) } : {},
                room_pic_placeholder: { asset: room.officialRoomPicRef ? officialBase + room.officialRoomPicRef : `${thumbnailUrlBase}${room.roomId}.png` },
            },
        };
    };

    const collapse = (index: number, searchCode: string) => {
        collapseNavigatorCategory(send, searchCode, searchResult?.filteringData ?? '');
        collapseCategory(index, searchCode);
    };

    const expand = (index: number, searchCode: string) => {
        expandNavigatorCategory(send, searchCode, searchResult?.filteringData ?? '');
        expandCategory(index, searchCode);
    };

    /** Saved only while there are results; the left pane is shown either way. */
    const addQuickLink = (searchCode: string) => {
        if (searchResult) addNavigatorSavedSearch(send, searchCode, searchResult.filteringData);

        setLeftPaneHidden(false);
    };

    const showMore = (searchCode: string) => showMoreOfNavigatorBlock(send, searchCode, searchResult?.filteringData ?? '');

    const toggleMode = (searchCode: string, mode: number) => {
        const next = mode === RESULTS_MODE_ROWS ? RESULTS_MODE_TILES : RESULTS_MODE_ROWS;

        setNavigatorViewMode(send, searchCode, next);
        setViewMode(searchCode, next);
    };

    const blockItem = (block: ISearchResultList, index: number): TemplateItem => {
        const title = block.text === '' ? `\${navigator.searchcode.title.${block.searchCode}}` : block.text;
        const key = `${index}:${block.searchCode}`;
        const open = blocksOpen[index] ?? false;
        // Sizes the block to the list it is going into.
        const fitToList = ({ root }: TemplateWindows) => {
            const container = root();
            const list = ancestorNamed(container, 'block_results');

            if (container && list) container.setWidth(list.width - MARGIN_LAYOUT_CATEGORY_CONTAINER);
        };

        if (!open) {
            return {
                key,
                from: 'category_container_collapsed',
                arrange: fitToList,
                bindings: {
                    category_name: { caption: title },
                    category_show_more: { visible: block.actionAllowed === 1, onPointerTap: () => showMore(block.searchCode) },
                    category_expand: {
                        onPointerTap: (event) => {
                            // The button sits in the name region. A click it handled does not go on
                            // to expand the region, as in Flash.
                            event.stopPropagation();
                            expand(index, block.searchCode);
                        },
                    },
                    category_name_region: { onPointerTap: () => expand(index, block.searchCode) },
                    category_add_quick_link: { visible: !isOfficialView, onPointerTap: () => addQuickLink(block.searchCode) },
                },
            };
        }

        const mode = (!canToggleView && searchCodeOriginal !== 'official_view') ? RESULTS_MODE_ROWS : (viewModes[block.searchCode] ?? block.viewMode);
        // The alternating colour steps once per row, or once per full tile container.
        const rowItems = block.guestRooms.map((room, roomIndex) => rowItem(room, ((1 + roomIndex) % 2 === 0) ? ALTERNATING_COLOR_NONE : ALTERNATING_COLOR_MOD));
        const tileContainers: TemplateItem[] = [];

        for (let start = 0; start < block.guestRooms.length; start += TILES_PER_CONTAINER) {
            const rooms = block.guestRooms.slice(start, start + TILES_PER_CONTAINER);

            tileContainers.push({
                key: `tiles:${rooms[0].roomId}`,
                from: 'navigator_entry_tile_container',
                bindings: { navigator_entry_tile_container: { items: rooms.map(tileItem) } },
            });
        }

        return {
            key,
            from: 'category_container',
            arrange: (windows) => {
                // The block is sized to a row per room and one over.
                const rowsHeight = ROW_ENTRY_HEIGHT * (block.guestRooms.length + 1);

                fitToList(windows);
                windows.root()?.setHeight(16 + rowsHeight);
                windows.find('category_content_background')?.setHeight(12 + rowsHeight);
            },
            bindings: {
                category_name: { caption: title },
                category_back: { visible: block.actionAllowed === 2, onPointerTap: () => goBackNavigatorSearch(send) },
                category_collapse: { visible: block.actionAllowed !== 2, onPointerTap: () => collapse(index, block.searchCode) },
                category_name_region: { onPointerTap: () => collapse(index, block.searchCode) },
                category_show_more: { visible: block.actionAllowed === 1, onPointerTap: () => showMore(block.searchCode) },
                category_add_quick_link: { visible: !isOfficialView, onPointerTap: () => addQuickLink(block.searchCode) },
                // Without the thumbnail camera perk both toggles are removed from the controls.
                category_toggle_tiles: { visible: canToggleView && mode === RESULTS_MODE_ROWS, onPointerTap: () => toggleMode(block.searchCode, mode) },
                category_toggle_rows: { visible: canToggleView && mode === RESULTS_MODE_TILES, onPointerTap: () => toggleMode(block.searchCode, mode) },
                // No spacing for rows: the layout's 5 is the tile containers'.
                category_content: mode === RESULTS_MODE_ROWS ? { spacing: 0, items: rowItems } : { items: tileContainers },
            },
        };
    };

    /** The search's title with its filter after a dash, or a category's own name. */
    const quickLinkCaption = (searchCode: string, filter: string) => {
        const suffix = filter !== '' ? ` - ${filter}` : '';

        if (searchCode.startsWith('category__')) return searchCode.slice('category__'.length) + suffix;

        return t(`navigator.searchcode.title.${searchCode}`, searchCode) + suffix;
    };

    const bindings: TemplateBindings = {
        '': { caption: isSearching ? '${navigator.title.is.busy}' : '${navigator.title}' },
        search_waiting_for_results_mask: { visible: isSearching },

        left_pane: { visible: !leftPaneHidden },
        left_hide_container: { visible: !leftPaneHidden },
        left_show_container: { visible: leftPaneHidden },
        temp_back: {
            onPointerTap: () => {
                setLeftPaneHidden(!leftPaneHidden);
                hideRoomInfo();
            },
        },
        quicklinks_list: {
            items: savedSearches.map(link => ({
                key: String(link.id),
                from: 'quick_link',
                bindings: {
                    quick_link: {
                        onPointerTap: () => performNavigatorSavedSearch(send, link.searchCode, link.filter),
                        onPointerOver: () => setHoveredQuickLink(link.id),
                        onPointerOut: () => setHoveredQuickLink(undefined),
                    },
                    quick_link_text: { caption: quickLinkCaption(link.searchCode, link.filter) },
                    remove_quick_link: {
                        visible: hoveredQuickLink === link.id,
                        onPointerTap: (event) => {
                            // The button's click is its own: the row's search does not run.
                            event.stopPropagation();
                            deleteNavigatorSavedSearch(send, link.id);
                        },
                    },
                },
            })),
        },

        top_view_select_tab_context: {
            items: topLevelContexts.map(context => ({
                key: context.searchCode,
                from: 'top_view_select_tab_button',
                bindings: {
                    top_view_select_tab_button: {
                        caption: `\${navigator.toplevelview.${context.searchCode}}`,
                        selected: topLevelContext?.searchCode === context.searchCode,
                        onPointerTap: () => {
                            setTopLevelContext(context);
                            search(context.searchCode, '');
                        },
                    },
                },
            })),
        },

        create_room: {
            onPointerTap: () => {
                showWindow('navigator_room_create');
                hideRoomInfo();
            },
        },
        random_room_border: { visible: !showPromote },
        random_room: {
            onPointerTap: () => {
                // The empty category means any.
                goToPromotedRoom(send, '');
                hideRoomInfo();
                hide();
            },
        },
        promote_room_border: { visible: showPromote },
        promote_room: {
            onPointerTap: () => {
                openClientLink(send, 'catalog/open/room_ad');
                hideRoomInfo();
            },
        },

        filter_type_drop_menu: {
            selection: Math.max(0, NAVIGATOR_FILTER_TYPES.findIndex(x => x.type === filterType)),
            onSelect: index => setFilterType(NAVIGATOR_FILTER_TYPES[index].type),
        },
        search_input: {
            caption: placeholderShown ? t('navigator.filter.input.placeholder', 'filter rooms by...') : searchFilter,
            // Grey italic for the placeholder, black for the text.
            color: placeholderShown ? 0x9f9f9f : 0x000000,
            italic: placeholderShown,
            onFocus: () => setPlaceholderShown(false),
            onChange: setSearchFilter,
            onEnter: () => search(searchCodeOriginal, filterPrefix + searchFilter),
        },
        clear_search_button: {
            onPointerTap: () => {
                setPlaceholderShown(false);
                setSearchFilter('');
            },
        },
        'search.clear.icon': { asset: (showRefresh && searchFilter !== '') ? 'habbo-window-manager-com-icons_close' : 'habbo-window-manager-com-common_small_pen' },
        refreshButtonContainer: { visible: showRefresh },
        refreshButton: { onPointerTap: () => refreshNavigatorSearch(send) },

        block_results: {
            autoHideScrollBar: false,
            items: blocks.length
                ? blocks.map(blockItem)
                : [ { key: 'no_results', from: 'no_results_container' } ],
        },
    };

    /**
     * Without the left pane the window narrows and the right pane moves in. The window's size is set
     * last for the preference sync to read.
     */
    const arrange = ({ find, root }: TemplateWindows) => {
        const window = root();

        if (!window) return;

        const leftPane = find('left_pane');
        const rightPane = find('right_pane');

        if (leftPaneHidden && leftPane && rightPane) {
            const tabs = find('top_view_select_tab_context');
            const shift = rightPane.x - leftPane.x + PANE_GAP;
            const width = window.width - shift + RIGHT_PANE_X_HIDDEN;

            rightPane.setParamFlag(H_STRETCH, false);
            rightPane.setX(RIGHT_PANE_X_HIDDEN);
            window.minWidth = width;
            window.maxWidth = width;
            window.setWidth(width);
            rightPane.setParamFlag(H_STRETCH, true);
            tabs?.setX(Math.trunc(STARTING_TAB_POSITION - (shift / 2)));
        }

        setWindowGeometry({ width: window.width, height: window.height });
    };

    return (
        <>
            <TemplateWindow
                id={TEMPLATE}
                frame={frame}
                height={openingHeight}
                bindings={bindings}
                arrange={arrange}
                context={{ tab: topLevelContext?.searchCode ?? '', searchCode: searchCodeOriginal }}
            />
            {roomInfoBubble && (
                <NavigatorRoomInfoPopup
                    room={roomInfoBubble.room}
                    x={roomInfoBubble.x}
                    y={roomInfoBubble.y}
                    serial={roomInfoBubble.serial}
                    onClose={hideRoomInfo}
                />
            )}
        </>
    );
};
