import { useUserStore } from '../useUserStore';

export const useOwnClubSubscription = () => useUserStore(x => x.clubSubscription);
