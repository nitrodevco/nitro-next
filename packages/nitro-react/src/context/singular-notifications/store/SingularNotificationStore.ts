/**
 * The notification windows that are windows rather than bubbles: MOTD, the club gift and safety lock
 * notifications docked in the toolbar's extension column, the new feature promotions and the epic
 * popup. The bubble stack is `notificationStore`. An app-wide singleton: the packets that raise
 * these arrive whatever is open, and the extension column reads them from here.
 */
import { createStore } from 'zustand';

import { createEpicPopupSlice, EpicPopupSlice } from './EpicPopupSlice';
import { createMotdNotificationSlice, MotdNotificationSlice } from './MotdNotificationSlice';
import { createNewFeatureNotificationSlice, NewFeatureNotificationSlice } from './NewFeatureNotificationSlice';
import { createToolbarNotificationSlice, ToolbarNotificationSlice } from './ToolbarNotificationSlice';

export type SingularNotificationStore = MotdNotificationSlice & ToolbarNotificationSlice & NewFeatureNotificationSlice & EpicPopupSlice;

export const createSingularNotificationStore = () => createStore<SingularNotificationStore>()((set, get, store) => ({
    ...createMotdNotificationSlice(set, get, store),
    ...createToolbarNotificationSlice(set, get, store),
    ...createNewFeatureNotificationSlice(set, get, store),
    ...createEpicPopupSlice(set, get, store),
}));

export const singularNotificationStore = createSingularNotificationStore();
