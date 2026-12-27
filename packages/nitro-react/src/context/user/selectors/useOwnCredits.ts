import { useUserStore } from '../useUserStore';

export const useOwnCredits = () => useUserStore(x => x.credits);
