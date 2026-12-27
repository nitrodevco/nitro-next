import { useUserStore } from '../useUserStore';

/** -1 until the user object arrives. */
export const useOwnUserId = () => useUserStore(x => x.userId);
