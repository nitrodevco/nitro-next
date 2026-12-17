/**
 * Build 140's `UnknownDefaultActionType_0b1060` - moves the picked furni towards a furni or a user.
 *
 * Int params: `[ the target is a user, tiles to move ]`. The moving furni is furni source 0, the target
 * the merged section of furni source 1 and user source 0.
 */
import { WIRED_SOURCE_FURNI, WIRED_SOURCE_USER, type WiredElementDefinition } from '../../WiredElement';
import { getWiredBoolean, getWiredInt } from '../../WiredTriggerable';
import { ActionTypeCodes } from './actionCodes';

/** `NumberInputParam(1, 1, 100)`. */
export const MOVE_TOWARDS_MIN_TILES = 1;
export const MOVE_TOWARDS_MAX_TILES = 100;

export interface MoveTowardsActionForm {
    targetIsUser: boolean;
    tiles: number;
}

export const moveTowardsAction: WiredElementDefinition<MoveTowardsActionForm> = {
    holder: 'action',
    code: ActionTypeCodes.MOVE_TOWARDS,
    createForm: triggerable => ({ targetIsUser: getWiredBoolean(triggerable, 0), tiles: getWiredInt(triggerable, 1) }),
    readIntParams: form => [ form.targetIsUser ? 1 : 0, form.tiles ],
    furniSelectionTitle: () => 'wiredfurni.params.sources.furni.title.mv.0',
    mergedSelections: [ [ 1, 0 ] ],
    mergedSelectionTitle: () => 'wiredfurni.params.sources.merged.title.target_location',
    getMergedType: form => (form.targetIsUser ? WIRED_SOURCE_USER : WIRED_SOURCE_FURNI),
    setMergedType: (form, _id, sourceType) => ({ ...form, targetIsUser: sourceType === WIRED_SOURCE_USER }),
    advancedAlwaysVisible: true,
    forceHidePickFurniInstructions: true,
};
