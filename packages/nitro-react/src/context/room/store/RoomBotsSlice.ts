import { IBotSkillWithCommand } from '@nitrodevco/nitro-packets';
import { PointData } from 'pixi.js';
import { StateCreator } from 'zustand';

/** The skill configuration windows a rentable bot's menu opens: `BotSkillConfigurationViewBase`. */
export const BOT_SKILL_SETUP_CHAT = 2;
export const BOT_SKILL_CHANGE_NAME = 5;

export interface RoomBotSkillConfiguration {
    botId: number;
    skillType: number;
    /** Where it opens: the bottom centre of the menu it was opened from, on the desktop. */
    point: PointData;
    /** Tells one opening from the next: a window opened again is put at its new point. */
    openingId: number;
    /** The bot's current setting for that skill, once the server has answered. */
    data: string | undefined;
}

type State = {
    /** The skills that carry a command (links, NUX steps), by bot server id - `BotSkillListUpdateMessage`. */
    botSkillsById: Record<number, IBotSkillWithCommand[]>;
    /** The open windows, the last opened at the end: one for each skill (`AvatarInfoWidget.openBotSkillConfigurationView`). */
    botSkillConfigurations: RoomBotSkillConfiguration[];
    /** A bot whose menu the server asked to open, until it is opened. */
    forcedBotMenuId: number | undefined;
};

type Actions = {
    setBotSkills: (botId: number, skills: IBotSkillWithCommand[]) => void;
    openBotSkillConfiguration: (botId: number, skillType: number, point: PointData) => void;
    /** Ignored unless it answers a window that is open. */
    setBotSkillConfigurationData: (botId: number, skillType: number, data: string) => void;
    closeBotSkillConfiguration: (skillType: number) => void;
    setForcedBotMenuId: (botId: number | undefined) => void;
};

export const RoomBotsSliceInitialState: State = {
    botSkillsById: {},
    botSkillConfigurations: [],
    forcedBotMenuId: undefined,
};

export type RoomBotsSlice = State & Actions;

export const createRoomBotsSlice: StateCreator<RoomBotsSlice, [], [], RoomBotsSlice> = set => ({
    ...RoomBotsSliceInitialState,
    setBotSkills: (botId, skills) => set(x => ({ botSkillsById: { ...x.botSkillsById, [botId]: skills } })),
    openBotSkillConfiguration: (botId, skillType, point) => set((x) => {
        const openingId = Math.max(0, ...x.botSkillConfigurations.map(open => open.openingId)) + 1;
        const others = x.botSkillConfigurations.filter(open => open.skillType !== skillType);

        return { botSkillConfigurations: [ ...others, { botId, skillType, point, openingId, data: undefined } ] };
    }),
    setBotSkillConfigurationData: (botId, skillType, data) => set((x) => {
        if (!x.botSkillConfigurations.some(open => (open.botId === botId) && (open.skillType === skillType))) return x;

        return { botSkillConfigurations: x.botSkillConfigurations.map(open => (((open.botId === botId) && (open.skillType === skillType)) ? { ...open, data } : open)) };
    }),
    closeBotSkillConfiguration: skillType => set(x => ({ botSkillConfigurations: x.botSkillConfigurations.filter(open => open.skillType !== skillType) })),
    setForcedBotMenuId: forcedBotMenuId => set({ forcedBotMenuId }),
});
