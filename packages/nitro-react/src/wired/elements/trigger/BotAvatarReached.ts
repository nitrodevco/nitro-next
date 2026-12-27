/**
 * Fires when the named bot reaches a user (`BOT_AVATAR_REACHED`).
 *
 * String param: the bot's name. The user source section is titled for bots. It has the same inputs
 * as `BotDestinationReached`, whose form and view it shares.
 */
import type { WiredElementDefinition } from '../../WiredElement';
import type { TriggerBotNameForm } from './BotDestinationReached';
import { TriggerConfCodes } from './triggerCodes';

export const botAvatarReachedTrigger: WiredElementDefinition<TriggerBotNameForm> = {
    holder: 'trigger',
    code: TriggerConfCodes.BOT_AVATAR_REACHED,
    createForm: triggerable => ({ botName: triggerable.stringParam }),
    readStringParam: form => form.botName,
    userSelectionTitle: () => 'wiredfurni.params.sources.users.title.bots',
};
