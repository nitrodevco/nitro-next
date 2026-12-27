import { PerkCode } from '../perks';
import { useUserStore } from '../useUserStore';

/** Whether the server sent the perk as allowed. */
export const useOwnPerkAllowed = (code: PerkCode) => useUserStore(x => x.perks.get(code)?.isAllowed === true);
