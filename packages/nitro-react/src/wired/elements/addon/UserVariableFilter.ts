/** `VariableFilter` sorting by a user variable; see it for the params (`wf_xtra_filter_users_by_var`). */
import { WiredVariableTarget } from '@nitrodevco/nitro-packets';

import { AddonCodes } from './addonCodes';
import { createVariableFilterAddon } from './VariableFilter';

export const userVariableFilterAddon = createVariableFilterAddon(AddonCodes.USER_VARIABLE_FILTER, Number(WiredVariableTarget.User));
