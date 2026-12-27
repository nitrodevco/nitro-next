/**
 * Selects the users in a game team, or in any team (`USERS_IN_TEAM`).
 *
 * Int params: `[ team ]`, 0 (any) to 4.
 */
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredInt } from '../../WiredTriggerable';
import { SelectorCodes } from './selectorCodes';

export interface UsersInTeamSelectorForm {
    team: number;
}

export const usersInTeamSelector: WiredElementDefinition<UsersInTeamSelectorForm> = {
    holder: 'selector',
    code: SelectorCodes.USERS_IN_TEAM,
    createForm: triggerable => ({ team: getWiredInt(triggerable, 0) }),
    readIntParams: form => [ form.team ],
};
