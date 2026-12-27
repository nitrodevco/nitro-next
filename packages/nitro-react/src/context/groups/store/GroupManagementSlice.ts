import { ColorConverter } from '@nitrodevco/nitro-api';
import { GUILD_TYPE_REGULAR, IGuildBadgeSettings, IGuildColorData, IGuildCreationData, IGuildEditData, IGuildEditorData, IRoomEntryData } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

import { BadgeLayerOptions, badgeLayersFromSettings, badgePrimaryColorIndex, badgeSecondaryColorIndex } from './badgeLayerOptions';

/** The wizard's steps, and the edit window's tabs. */
export const GROUP_MANAGEMENT_VIEW_IDENTITY = 1;
export const GROUP_MANAGEMENT_VIEW_BADGE = 2;
export const GROUP_MANAGEMENT_VIEW_COLORS = 3;
export const GROUP_MANAGEMENT_VIEW_CONFIRM = 4;
export const GROUP_MANAGEMENT_VIEW_SETTINGS = 5;

export const GROUP_MAX_NAME_LENGTH = 30;
export const GROUP_MAX_DESCRIPTION_LENGTH = 255;

/** The rights level for members, which is also the fallback when no box is ticked. */
export const GUILD_RIGHTS_MEMBERS = 0;
export const GUILD_RIGHTS_ADMINS = 1;

/**
 * The management window's session: the group's data and the form it edits. Flash reads the form back
 * from its windows on every step change; here the form is the state.
 *
 * `exists` false is the four-step creation wizard, true the four-tab editor of an existing group.
 */
export interface GroupManagementSession {
    exists: boolean;
    isOwner: boolean;
    groupId: number;
    ownedRooms: IRoomEntryData[];
    /** Creation only: named in the buy panel. */
    costInCredits: number;
    /** Editing only: the badge the group wears, and how many members it has. */
    badgeCode: string;
    membershipCount: number;
    /** The badge the server sent, which the badge step's reset link goes back to. */
    badgeSettings: IGuildBadgeSettings[];
    /** The colours the server sent, which the colour step's reset link goes back to. */
    originalPrimaryColorId: number;
    originalSecondaryColorId: number;
    name: string;
    description: string;
    baseRoomId: number;
    layers: BadgeLayerOptions[];
    primaryColorId: number;
    secondaryColorId: number;
    guildType: number;
    rightsLevel: number;
    /**
     * The base room the user has already been warned carries room controllers, so warning about it
     * again does not stop them leaving step one.
     */
    warnedControllersRoomId: number;
    /** Whether the colour step has been seeded from the badge yet. */
    colorsSeeded: boolean;
}

type State = {
    session: GroupManagementSession | undefined;
    /** The step or tab being shown, one of the `GROUP_MANAGEMENT_VIEW_*` values. */
    step: number;
    /** The badge layer whose symbol is being picked; the picker replaces the layer list while it is set. */
    pickingLayerIndex: number | undefined;
    /** Asked for once a session. */
    editorData: IGuildEditorData | undefined;
    /** 0 when the welcome window is closed. */
    createdGroupId: number;
    /** Picks between the join and the manage wording of the club-required window. */
    hcRequiredFor: 'join' | 'manage' | undefined;
};

type Actions = {
    openGroupCreation: (data: IGuildCreationData) => void;
    openGroupEdit: (data: IGuildEditData) => void;
    closeGroupManagement: () => void;
    setGroupManagementStep: (step: number) => void;
    setGroupManagementName: (name: string) => void;
    setGroupManagementDescription: (description: string) => void;
    setGroupManagementBaseRoom: (baseRoomId: number) => void;
    /** A room made from the wizard's link goes to the top of the list and is selected. */
    addGroupManagementRoom: (roomId: number, roomName: string) => void;
    setGroupBadgeLayer: (layerIndex: number, layer: BadgeLayerOptions) => void;
    resetGroupBadge: () => void;
    resetGroupColors: () => void;
    setGroupPrimaryColor: (primaryColorId: number) => void;
    setGroupSecondaryColor: (secondaryColorId: number) => void;
    setGroupType: (guildType: number) => void;
    setGroupRightsLevel: (rightsLevel: number) => void;
    setGroupWarnedControllersRoom: (roomId: number) => void;
    /**
     * A new group's guild colours start as the badge's own, matched into the guild palettes. Does
     * nothing once seeded, or while editing.
     */
    seedGroupColorsFromBadge: () => void;
    openBadgePartPicker: (layerIndex: number) => void;
    /** Also when the step is left with the picker open. */
    closeBadgePartPicker: () => void;
    setGuildEditorData: (editorData: IGuildEditorData) => void;
    setCreatedGroupId: (createdGroupId: number) => void;
    setHcRequiredFor: (hcRequiredFor: 'join' | 'manage' | undefined) => void;
};

export const GroupManagementSliceInitialState: State = {
    session: undefined,
    step: GROUP_MANAGEMENT_VIEW_IDENTITY,
    pickingLayerIndex: undefined,
    editorData: undefined,
    createdGroupId: 0,
    hcRequiredFor: undefined,
};

export type GroupManagementSlice = State & Actions;

/** The wizard runs from identity to confirm; settings is a tab only. */
export const limitGroupManagementStep = (step: number): number =>
    Math.max(GROUP_MANAGEMENT_VIEW_IDENTITY, Math.min(step, GROUP_MANAGEMENT_VIEW_CONFIRM));

/** The palette entry nearest a badge colour in CIE Lab space. */
const findClosestColorId = (color: IGuildColorData, palette: IGuildColorData[]): number => {
    const target = ColorConverter.rgb2CieLab(color.color);

    let best = 0;
    let bestDistance = Number.MAX_VALUE;

    for (let i = 0; i < palette.length; i++) {
        const candidate = ColorConverter.rgb2CieLab(palette[i].color);
        const distance = Math.pow(target.x - candidate.x, 2) + Math.pow(target.y - candidate.y, 2) + Math.pow(target.z - candidate.z, 2);

        if (distance >= bestDistance) continue;

        bestDistance = distance;
        best = i;
    }

    return palette[best]?.id ?? 0;
};

const matchGuildColorId = (badgeColorIndex: number, editorData: IGuildEditorData, palette: IGuildColorData[]): number => {
    if ((badgeColorIndex < 0) || !editorData.badgeColors.length || (badgeColorIndex >= editorData.badgeColors.length) || !palette.length) return 0;

    return findClosestColorId(editorData.badgeColors[badgeColorIndex], palette);
};

export const createGroupManagementSlice: StateCreator<GroupManagementSlice, [], [], GroupManagementSlice> = (set, get) => {
    /** Every action that edits the form leaves the session alone when there is none open. */
    const editSession = (change: (session: GroupManagementSession) => Partial<GroupManagementSession>) => set((x) => {
        if (!x.session) return x;

        return { session: { ...x.session, ...change(x.session) } };
    });

    return {
        ...GroupManagementSliceInitialState,
        openGroupCreation: data => set(x => ({
            step: GROUP_MANAGEMENT_VIEW_IDENTITY,
            pickingLayerIndex: undefined,
            session: {
                exists: false,
                isOwner: true,
                groupId: 0,
                ownedRooms: data.ownedRooms,
                costInCredits: data.costInCredits,
                badgeCode: '',
                membershipCount: 0,
                badgeSettings: data.badgeSettings,
                originalPrimaryColorId: 0,
                originalSecondaryColorId: 0,
                name: '',
                description: '',
                baseRoomId: 0,
                layers: badgeLayersFromSettings(data.badgeSettings, x.editorData),
                primaryColorId: 0,
                secondaryColorId: 0,
                guildType: GUILD_TYPE_REGULAR,
                rightsLevel: GUILD_RIGHTS_MEMBERS,
                warnedControllersRoomId: 0,
                colorsSeeded: false,
            },
        })),
        openGroupEdit: data => set(x => ({
            step: GROUP_MANAGEMENT_VIEW_IDENTITY,
            pickingLayerIndex: undefined,
            session: {
                exists: true,
                isOwner: data.isOwner,
                groupId: data.groupId,
                ownedRooms: data.ownedRooms,
                costInCredits: 0,
                badgeCode: data.badgeCode,
                membershipCount: data.membershipCount,
                badgeSettings: data.badgeSettings,
                originalPrimaryColorId: data.primaryColorId,
                originalSecondaryColorId: data.secondaryColorId,
                name: data.groupName,
                description: data.groupDescription,
                baseRoomId: data.baseRoomId,
                layers: badgeLayersFromSettings(data.badgeSettings, x.editorData),
                primaryColorId: data.primaryColorId,
                secondaryColorId: data.secondaryColorId,
                guildType: data.guildType,
                rightsLevel: data.rightsLevel,
                warnedControllersRoomId: 0,
                colorsSeeded: true,
            },
        })),
        closeGroupManagement: () => set({ session: undefined, pickingLayerIndex: undefined, step: GROUP_MANAGEMENT_VIEW_IDENTITY }),
        setGroupManagementStep: step => set({ step, pickingLayerIndex: undefined }),
        setGroupManagementName: name => editSession(() => ({ name })),
        setGroupManagementDescription: description => editSession(() => ({ description })),
        setGroupManagementBaseRoom: baseRoomId => editSession(() => ({ baseRoomId })),
        addGroupManagementRoom: (roomId, roomName) => editSession(session => ({
            ownedRooms: [ { roomId, roomName, hasControllers: false }, ...session.ownedRooms ],
            baseRoomId: roomId,
        })),
        setGroupBadgeLayer: (layerIndex, layer) => editSession(session => ({
            layers: session.layers.map(existing => ((existing.layerIndex === layerIndex) ? layer : existing)),
        })),
        resetGroupBadge: () => editSession(session => ({ layers: badgeLayersFromSettings(session.badgeSettings, get().editorData) })),
        resetGroupColors: () => editSession(session => ({
            primaryColorId: session.originalPrimaryColorId,
            secondaryColorId: session.originalSecondaryColorId,
        })),
        setGroupPrimaryColor: primaryColorId => editSession(() => ({ primaryColorId })),
        setGroupSecondaryColor: secondaryColorId => editSession(() => ({ secondaryColorId })),
        setGroupType: guildType => editSession(() => ({ guildType })),
        setGroupRightsLevel: rightsLevel => editSession(() => ({ rightsLevel })),
        setGroupWarnedControllersRoom: warnedControllersRoomId => editSession(() => ({ warnedControllersRoomId })),
        seedGroupColorsFromBadge: () => {
            const { editorData } = get();

            if (!editorData) return;

            editSession((session) => {
                if (session.colorsSeeded) return {};

                return {
                    colorsSeeded: true,
                    primaryColorId: matchGuildColorId(badgePrimaryColorIndex(session.layers, editorData), editorData, editorData.guildPrimaryColors),
                    secondaryColorId: matchGuildColorId(badgeSecondaryColorIndex(session.layers), editorData, editorData.guildSecondaryColors),
                };
            });
        },
        openBadgePartPicker: pickingLayerIndex => set({ pickingLayerIndex }),
        closeBadgePartPicker: () => set({ pickingLayerIndex: undefined }),
        setGuildEditorData: editorData => set((x) => {
            // A session opened before the parts arrived can only read its badge back once they have.
            if (!x.session) return { editorData };

            return { editorData, session: { ...x.session, layers: badgeLayersFromSettings(x.session.badgeSettings, editorData) } };
        }),
        setCreatedGroupId: createdGroupId => set({ createdGroupId }),
        setHcRequiredFor: hcRequiredFor => set({ hcRequiredFor }),
    };
};
