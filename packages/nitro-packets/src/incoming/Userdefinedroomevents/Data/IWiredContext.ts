import { IAllVariablesInRoom } from './IAllVariablesInRoom';
import { ISharedGlobalPlaceholderList } from './ISharedGlobalPlaceholderList';
import { ISharedVariableList } from './ISharedVariableList';
import { ITextPlaceholders } from './ITextPlaceholders';
import { IVariableInfoAndHolders } from './IVariableInfoAndHolders';
import { IVariableInfoAndValue } from './IVariableInfoAndValue';
import { IVariableLeaderboardContext } from './IVariableLeaderboard';
import { IVariableList } from './IVariableList';

/** Build 140's `UnknownClass_522b45`. */
export interface IWiredContextGroup {
    id: number;
    name: string;
}

/** Build 140's `UnknownClass_e49740`: an option some context menu add-on in the room has. */
export interface IWiredContextMenuEntry {
    id: number;
    name: string;
    /** It is in the menu of users, not of furni. */
    forUsers: boolean;
}

export interface IWiredContext {
    roomVariablesList?: IAllVariablesInRoom;
    furniVariableInfo?: IVariableInfoAndHolders;
    userVariableInfo?: IVariableInfoAndHolders;
    globalVariableInfo?: IVariableInfoAndValue;
    rulesetVariables?: IVariableList;
    referenceVariablesList?: ISharedVariableList;
    referencePlaceholderList?: ISharedGlobalPlaceholderList;
    /** Section 7: what the message editor's "Add placeholder" button lists. */
    textPlaceholders?: ITextPlaceholders;
    /** Section 8: the Leaderboard add-on's overlay, tile and stacked variables. */
    variableLeaderboardContext?: IVariableLeaderboardContext;
    /** Section 9: the groups the invite and remove effects may be set to. */
    groups?: IWiredContextGroup[];
    /** Section 10: the inputs the room's wired windows can give. */
    wiredUiInputs?: string[];
    /** Section 11: what the context menu trigger can be set to. */
    contextMenuOptions?: IWiredContextMenuEntry[];
    /** Section 12: whether the room has what the speech visibility effect needs. */
    speechVisibilityEnabled?: boolean;
    /** Section 13: the avatar effects the effect wired may be set to; 0 is none. */
    effectIds?: number[];
}
