/** Selects the users a received signal carried (`USERS_FROM_SIGNAL`). No params and no inputs. */
import { noInputElement } from '../../WiredElement';
import { SelectorCodes } from './selectorCodes';

export const usersFromSignalSelector = noInputElement('selector', SelectorCodes.USERS_FROM_SIGNAL);
