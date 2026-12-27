/**
 * What every bot action shares: the title of the first user selection, which picks the bots the box
 * acts on. A bot action spreads `botActionType` into its definition.
 */
import type { WiredElementDefinition } from '../../WiredElement';

/** The first user selection is the bots. */
export const botUserSelectionTitle = (id: number): string =>
    ((id === 0) ? 'wiredfurni.params.sources.users.title.bots' : 'wiredfurni.params.sources.users.title');

/** For a bot action to spread into its definition. */
export const botActionType: Pick<WiredElementDefinition<unknown>, 'userSelectionTitle'> = {
    userSelectionTitle: botUserSelectionTitle,
};
