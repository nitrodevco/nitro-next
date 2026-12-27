/**
 * The campaign calendar's state (`HabboCampaigns`):
 *
 * - `calendar`: the last `CampaignCalendarData`, which the server sends unasked; the window opens
 *   only with one. A door opened is added to its `openedDays` here, not by a new one from the
 *   server.
 * - `selected`: the door the view has in the middle, -1 when none.
 * - `pendingDay`: the door last asked to open, -1 when none.
 * - `received`: what the last door opened gave, while the view that showed it is up.
 */
import type { CampaignCalendarDataMessageType } from '@nitrodevco/nitro-packets';
import { createStore } from 'zustand';

export interface CampaignCalendarReceived {
    /** The door it was drawn in: the one selected when it came. */
    day: number;
    productName: string;
    /** The custom image's url, or the furni's icon url. */
    image: string;
    furnitureIcon: boolean;
}

type State = {
    calendar: CampaignCalendarDataMessageType | undefined;
    visible: boolean;
    selected: number;
    pendingDay: number;
    received: CampaignCalendarReceived | undefined;
};

type Actions = {
    setCalendar: (calendar: CampaignCalendarDataMessageType) => void;
    show: () => void;
    hide: () => void;
    /** A door of the calendar; any other index changes nothing. */
    select: (selected: number) => void;
    setPendingDay: (pendingDay: number) => void;
    /** For a product the client knows: the pending door is opened. */
    doorOpened: (received: Omit<CampaignCalendarReceived, 'day'>) => void;
};

export type CampaignCalendarStore = State & Actions;

const INITIAL: State = {
    calendar: undefined,
    visible: false,
    selected: -1,
    pendingDay: -1,
    received: undefined,
};

export const createCampaignCalendarStore = () => createStore<CampaignCalendarStore>()(set => ({
    ...INITIAL,
    setCalendar: calendar => set({ calendar }),
    // Nothing selected here; the new view selects today's door.
    show: () => set(x => (x.calendar && !x.visible ? { visible: true, received: undefined, selected: -1 } : x)),
    hide: () => set({ visible: false, received: undefined, selected: -1 }),
    select: selected => set(x => ((x.calendar && selected >= 0 && selected < x.calendar.campaignDays) ? { selected, received: undefined } : x)),
    setPendingDay: pendingDay => set({ pendingDay }),
    doorOpened: received => set(x => (x.calendar
        ? { calendar: { ...x.calendar, openedDays: [ ...x.calendar.openedDays, x.pendingDay ] }, pendingDay: -1, received: x.visible ? { ...received, day: x.selected } : undefined }
        : x)),
}));

export const campaignCalendarStore = createCampaignCalendarStore();
