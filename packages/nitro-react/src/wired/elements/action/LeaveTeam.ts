/** Takes the selected users out of their game team (`LEAVE_TEAM`). No params and no inputs. */
import { noInputElement } from '../../WiredElement';
import { ActionTypeCodes } from './actionCodes';

export const leaveTeamAction = noInputElement('action', ActionTypeCodes.LEAVE_TEAM);
