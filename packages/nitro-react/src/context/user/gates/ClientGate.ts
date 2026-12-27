import { SecurityLevelEnum } from '@nitrodevco/nitro-api';

/** The Turbo extension that sends `permissionNodes`: see Turbo's `docs/client-capabilities.md`. */
export const TURBO_PERMISSION_NODES_CAPABILITY = 'permission.nodes';

/**
 * A feature only some users get. Flash asks `hasSecurity(level)`, a threshold, so a user given
 * anything at a level gets everything at it. A Turbo server asked for `permission.nodes` says which
 * nodes the user holds instead, and the gate asks its `node`. Every server sends the level, so a
 * gate always has an answer. `node` is `null` for a gate with no server node, which keeps to the
 * level everywhere.
 */
export type ClientGate = {
    readonly node: string | null;
    readonly level: SecurityLevelEnum;
};

/**
 * Every security level gate the client draws, with the Turbo node that stands behind it. Turbo
 * registers each node with this `level` as its client level, so the two answers agree for a Flash
 * client and for this one. See Turbo's `docs/permissions-client-gates.md` and
 * `docs/client-capabilities.md`.
 */
export const ClientGates = {
    /** Acts as a controller of every room. */
    AnyRoomController: { node: 'room.control.any', level: SecurityLevelEnum.Moderator },
    /** The Builders Club catalogue without a membership. */
    BuildersClubCatalog: { node: 'catalog.builders_club.without_membership', level: SecurityLevelEnum.Moderator },
    /** `:furni`, the furni chooser in any room. No server node. */
    FurniChooserAnyRoom: { node: null, level: SecurityLevelEnum.Partner },
    /** Delete any group. */
    DeleteAnyGroup: { node: 'guild.delete_any', level: SecurityLevelEnum.Moderator },
    /** Save a floor plan without Builders Club. */
    FloorPlanSaveWithoutClub: { node: 'room.floorplan.save_without_club', level: SecurityLevelEnum.Employee },
    /** Set a Vimeo display's video. */
    VimeoEdit: { node: 'room.furni.vimeo_edit', level: SecurityLevelEnum.Moderator },
    /** Control a YouTube display the user does not own. */
    YoutubeControlAny: { node: 'room.furni.youtube_any', level: SecurityLevelEnum.Employee },
    /** Cancel a rent on a space the user does not own. */
    RentCancelAny: { node: 'room.furni.rent_cancel_any', level: SecurityLevelEnum.Moderator },
    /** Save an ad furni's branding. */
    FurniBranding: { node: 'room.furni.branding', level: SecurityLevelEnum.Employee },
    /** "Pick up" (not "Eject") on somebody else's furni. */
    FurniSteal: { node: 'room.furni.steal', level: SecurityLevelEnum.Moderator },
    /** A furni's custom variables. */
    FurniCustomVariables: { node: 'room.furni.custom_variables', level: SecurityLevelEnum.Moderator },
    /** Send a gift without the sender's face. */
    GiftHideSender: { node: 'catalog.gift.hide_sender', level: SecurityLevelEnum.Moderator },
    /** Buy group furni for any group. */
    GuildAnyGroup: { node: 'catalog.guild.any_group', level: SecurityLevelEnum.Employee },
    /** Mark staff picks. */
    StaffPick: { node: 'navigator.staff_pick', level: SecurityLevelEnum.Community },
    /** Edit any room's event from its event card. No server node. */
    RoomEventModerator: { node: null, level: SecurityLevelEnum.Moderator },
    /** Staff-only flat categories. */
    StaffCategories: { node: 'navigator.category.staff', level: SecurityLevelEnum.Community },
    /** The wired menu, as the room's owner. */
    WiredMenu: { node: 'wired.menu', level: SecurityLevelEnum.Employee },
    /** The staff chat styles. */
    StaffChatStyles: { node: 'chat.style.staff', level: SecurityLevelEnum.Employee },
    /** The room create staff options. No server node. */
    RoomCreateStaffOptions: { node: null, level: SecurityLevelEnum.Employee },
    /** Staff are not shown the "door mode overridden" notice. No server node. */
    RoomSettingsStaff: { node: null, level: SecurityLevelEnum.Employee },
    /**
     * `:kick` and `:mute` left to the server, and `:aalert` and `:avisit` without being an
     * ambassador. No server node.
     */
    ChatStaffCommands: { node: null, level: SecurityLevelEnum.Employee },
    /** `:reload` and `:rollback` of any room's wired state. No server node. */
    RoomStateAnyRoom: { node: null, level: SecurityLevelEnum.Moderator },
    /** `game.center.enabled.forStaff` opens the game centre to staff. No server node. */
    GameCenterForStaff: { node: null, level: SecurityLevelEnum.Employee },
    /** The user classification window's classifications and its user info and visit links. No server node. */
    ModerationUserLinks: { node: null, level: SecurityLevelEnum.Moderator },
    /** Not in Flash: the extension inspector, which shows a window element's template key on alt-click. */
    ExtensionInspector: { node: 'client.inspector', level: SecurityLevelEnum.Employee },
} as const satisfies Record<string, ClientGate>;

/** Whether a user with these rights passes `gate`: its node when the server sent nodes, its level otherwise. */
export const passesClientGate = (rights: { securityLevel: SecurityLevelEnum; permissionNodes: ReadonlySet<string> | null }, gate: ClientGate): boolean => {
    if (rights.permissionNodes && (gate.node !== null)) return rights.permissionNodes.has(gate.node);

    return Number(rights.securityLevel) >= Number(gate.level);
};
