/** The stack runs the effect it has not run for the longest time (`wf_xtra_unseen`). No inputs, no params. */
import { noInputElement } from '../../WiredElement';
import { AddonCodes } from './addonCodes';

export const unseenEffectAddon = noInputElement('addon', AddonCodes.UNSEEN);
