/** `VariableFilter` sorting by a furni variable; see it for the params (`wf_xtra_filter_furni_by_var`). */
import { WiredVariableTarget } from '@nitrodevco/nitro-packets';

import { AddonCodes } from './addonCodes';
import { createVariableFilterAddon } from './VariableFilter';

export const furniVariableFilterAddon = createVariableFilterAddon(AddonCodes.FURNI_VARIABLE_FILTER, Number(WiredVariableTarget.Furni));
