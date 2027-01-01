import type { AvatarGenderType } from '@nitrodevco/nitro-api';
import type { IMyCfhReportStatus, ISanctionStatusEntry } from '@nitrodevco/nitro-packets';

import type { CatalogRoomAdExtension } from '#base/context/catalog';
import type { HelpReportEntry } from '#base/context/help';
import type { WiredMenuWindowParams } from '#base/context/wired';

/**
 * How the avatar editor is opened. A clothing change booth passes params to dress itself: the outfit
 * the furni holds is loaded instead of the user's look, and saving writes back to it. Opened on the
 * user, it needs no params.
 */
type AvatarEditorWindowParams = {
    clothingChange?: {
        objectId: number;
        figure: string;
        gender: AvatarGenderType;
    };
};

/**
 * The catalogue opened on a page (by id or name) or an offer; a page id with an offer id opens the
 * page with the offer picked. `roomAdExtension`: the room ad page opened in extended mode.
 * `reopenedByPlacement`: the builders club catalogue shown again once its offer was put down, which
 * asks for no furni count.
 */
type CatalogWindowParams = { pageId?: number; pageName?: string; offerId?: number; roomAdExtension?: CatalogRoomAdExtension; reopenedByPlacement?: boolean };

/**
 * Every window the client can show, with the params `showWindow` opens it with. A new window
 * registers its name and params type here.
 */
export type WindowRegistry = {
    achievements: NoWindowParams;
    /** The quest list, from the progression menu or a `questengine/quests` link. */
    quests: NoWindowParams;
    avatar_editor: AvatarEditorWindowParams;
    /**
     * The paid name change, from an `avatareditor/namechange` link (the own profile's
     * `change_own_name`). The avatar editor's `avatar_name_change` is never shown.
     */
    paid_name_change: NoWindowParams;
    /** The account's other avatars, from the purse's settings list. */
    avatar_switcher: NoWindowParams;
    catalog: CatalogWindowParams;
    /** The Builders Club catalogue, see `getCatalogWindowName`. */
    builders_catalog: CatalogWindowParams;

    /** The friend list opened on a tab (`''` all closed). */
    friendlist: { tab?: '' | 'friends' | 'requests' | 'search' };
    friendlist_invite: NoWindowParams;
    friendlist_remove_confirmation: NoWindowParams;
    /** A user's extended profile. */
    user_profile: { userId?: number };

    /** The page the inventory opens on (`categoryViewId`). */
    inventory: { tab?: 'furni' | 'furni_by_room' | 'collectibles' | 'pets' | 'bots' | 'badges' };

    /** The avatar's effects wardrobe, from the avatar's own menu in the room. */
    avatar_effects: NoWindowParams;

    /** The room info panel and the room settings behind it, both from the room tools. */
    room_info: NoWindowParams;
    /**
     * With no `roomId` the window edits the room you are standing in; the navigator's room info
     * popup names another room and its group.
     */
    room_settings: { roomId?: number; groupId?: number };
    /** The word filter of the room in `roomFilterFlatId`. */
    room_filter: NoWindowParams;

    /** The room thumbnail camera, from the room info panel's `roomThumbnailCamera/open`. */
    room_thumbnail_camera: NoWindowParams;

    /** The floor plan editor, from the room info panel. */
    floor_plan_editor: NoWindowParams;

    /** The navigator, searching `searchCode` when given. */
    navigator: { searchCode?: string };
    /** Messenger conversations, from the toolbar. */
    messenger: NoWindowParams;

    /** Room creation, from the navigator's create room button. */
    navigator_room_create: NoWindowParams;

    /**
     * The wired menu, from the toolbar or a `wiredmenu/...` link. The setup dialog is not a window:
     * it opens when the server says so.
     */
    wired_menu: WiredMenuWindowParams;

    /** The sandbox self donation tool, from a `selfdonation/open` link on sandbox hotels only. */
    wired_self_donation: NoWindowParams;

    /** The toolbar's other settings, from the settings list under the purse. */
    toolbar_other_settings: NoWindowParams;

    /** The room camera's viewfinder, from the toolbar's camera icon. */
    camera: NoWindowParams;

    /** The toolbar's sound settings, from the settings list under the purse. */
    toolbar_sound_settings: NoWindowParams;

    /** The toolbar's chat settings, from the settings list under the purse. */
    toolbar_chat_settings: NoWindowParams;

    /** The toolbar's word filter, from the settings list under the purse. */
    toolbar_word_filter: NoWindowParams;

    /** The help window, from the purse's help button. */
    help: { entry?: HelpReportEntry; openedAt?: number };
    /** Opened by the `SanctionStatusEvent` that answers the help window's sanction status link. */
    help_sanction_info: { sanctions?: ISanctionStatusEntry[]; openedAt?: number };
    /** Opened by the answer to the help window's reports status link. */
    help_my_reports: { reports?: IMyCfhReportStatus[]; openedAt?: number };

    /** The vault, from `habboUI/open/vault` (the purse's earnings button or the new earnings bubble). */
    earnings: NoWindowParams;

    /**
     * The club centre, from `habboUI/open/hccenter`. `openedAt` tells each link apart, as each runs
     * it again even with the window up.
     */
    club_center: { openedAt?: number };

    /** The special items display, from a `special_items_display/<key>` link. */
    special_items_display: NoWindowParams;

    /** The cursed dragon adoption, from `cursed_dragon_adoption/open`. */
    cursed_dragon_adoption: NoWindowParams;

    /** The offer centre's reward list. */
    offer_center: NoWindowParams;

    /** The habbicon hub, from `habbicons/open`. */
    habbicons: NoWindowParams;

    /** The collectibles hub, from the me menu or a `collectibles/open` link. */
    collectibles: NoWindowParams;

    /**
     * The habbo pages viewer with the last page downloaded (`openHabboPage`). `download` counts the
     * downloads; each one scrolls the page back to its top.
     */
    habbo_pages: { caption?: string; html?: string; download?: number };

    /** The pet training window on a pet, from its owner's menu. */
    pet_training: { petId?: number; objectId?: number };

    /** The name change from the own avatar menu (`nameChangeCommands`). */
    name_change: NoWindowParams;
};

export type NoWindowParams = Record<string, unknown>;

export type WindowName = keyof WindowRegistry;

export type WindowParams<T extends WindowName = WindowName> = WindowRegistry[T];

export type VisibleWindows = { [K in WindowName]?: WindowRegistry[K] };
