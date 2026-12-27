import { useStore } from 'zustand';

import { CampaignCalendarStore, campaignCalendarStore } from './store/CampaignCalendarStore';

export function useCampaignCalendarStore<T>(selector: (state: CampaignCalendarStore) => T) {
    return useStore(campaignCalendarStore, selector);
}
