/**
 * Fires when the named bot reaches one of the picked furni (`BOT_DESTINATION_REACHED`).
 *
 * String param: the bot's name. The user source section is titled for bots.
 */
import type { WiredElementDefinition } from '../../WiredElement';
import { TriggerConfCodes } from './triggerCodes';

/** The bot name field, also `BotAvatarReached`'s. */
export const TRIGGER_BOT_NAME_MAX_CHARACTERS = 32;

export interface TriggerBotNameForm {
    botName: string;
}

export const botDestinationReachedTrigger: WiredElementDefinition<TriggerBotNameForm> = {
    holder: 'trigger',
    code: TriggerConfCodes.BOT_DESTINATION_REACHED,
    createForm: triggerable => ({ botName: triggerable.stringParam }),
    readStringParam: form => form.botName,
    userSelectionTitle: () => 'wiredfurni.params.sources.users.title.bots',
};
