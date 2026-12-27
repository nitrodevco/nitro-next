import { useUserStore } from '../useUserStore';

export const useAccountSafetyLocked = () => useUserStore(x => x.accountSafetyLocked);
