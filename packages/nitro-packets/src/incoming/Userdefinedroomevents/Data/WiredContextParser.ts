// Body filled by hand from D:\Habbo\packet-tool\out - the generator has no preserve step, so re-apply after a regeneration.
import { IMessageDataWrapper, ParseArray, ParseStrings } from '@nitrodevco/nitro-api';

import { AllVariablesInRoomParser } from './AllVariablesInRoomParser';
import { IAllVariablesInRoom } from './IAllVariablesInRoom';
import { ISharedGlobalPlaceholderList } from './ISharedGlobalPlaceholderList';
import { ISharedVariableList } from './ISharedVariableList';
import { ITextPlaceholders } from './ITextPlaceholders';
import { IVariableInfoAndHolders } from './IVariableInfoAndHolders';
import { IVariableInfoAndValue } from './IVariableInfoAndValue';
import { IVariableLeaderboardContext } from './IVariableLeaderboard';
import { IVariableList } from './IVariableList';
import { IWiredContext, IWiredContextGroup, IWiredContextMenuEntry } from './IWiredContext';
import { SharedGlobalPlaceholderListParser } from './SharedGlobalPlaceholderListParser';
import { SharedVariableListParser } from './SharedVariableListParser';
import { TextPlaceholdersParser } from './TextPlaceholdersParser';
import { VariableInfoAndHoldersParser } from './VariableInfoAndHoldersParser';
import { VariableInfoAndValueParser } from './VariableInfoAndValueParser';
import { VariableLeaderboardContextParser } from './VariableLeaderboardParsers';
import { VariableListParser } from './VariableListParser';
import { WiredFurniActionEnum } from './WiredFurniActionEnum';

export const WiredContextParser = (wrapper: IMessageDataWrapper): IWiredContext => {
    let roomVariablesList: IAllVariablesInRoom | undefined;
    let furniVariableInfo: IVariableInfoAndHolders | undefined;
    let userVariableInfo: IVariableInfoAndHolders | undefined;
    let globalVariableInfo: IVariableInfoAndValue | undefined;
    let rulesetVariables: IVariableList | undefined;
    let referenceVariablesList: ISharedVariableList | undefined;
    let referencePlaceholderList: ISharedGlobalPlaceholderList | undefined;
    let textPlaceholders: ITextPlaceholders | undefined;
    let variableLeaderboardContext: IVariableLeaderboardContext | undefined;
    let groups: IWiredContextGroup[] | undefined;
    let wiredUiInputs: string[] | undefined;
    let contextMenuOptions: IWiredContextMenuEntry[] | undefined;
    let speechVisibilityEnabled: boolean | undefined;
    let effectIds: number[] | undefined;
    const count = wrapper.readInt();
    for (let i2 = 0; i2 < count; i2++) {
        const section: WiredFurniActionEnum = wrapper.readInt();

        switch (section) {
            case WiredFurniActionEnum.RoomVariables:
                roomVariablesList = AllVariablesInRoomParser(wrapper);
                break;
            case WiredFurniActionEnum.FurniVariableInfo:
                furniVariableInfo = VariableInfoAndHoldersParser(wrapper);
                break;
            case WiredFurniActionEnum.UserVariableInfo:
                userVariableInfo = VariableInfoAndHoldersParser(wrapper);
                break;
            case WiredFurniActionEnum.GlobalVariableInfo:
                globalVariableInfo = VariableInfoAndValueParser(wrapper);
                break;
            case WiredFurniActionEnum.ReferenceVariables:
                referenceVariablesList = SharedVariableListParser(wrapper);
                break;
            case WiredFurniActionEnum.RulesetVariables:
                rulesetVariables = VariableListParser(wrapper);
                break;
            case WiredFurniActionEnum.ReferencePlaceholders:
                referencePlaceholderList = SharedGlobalPlaceholderListParser(wrapper);
                break;
            case WiredFurniActionEnum.TextPlaceholders:
                textPlaceholders = TextPlaceholdersParser(wrapper);
                break;
            case WiredFurniActionEnum.VariableLeaderboard:
                variableLeaderboardContext = VariableLeaderboardContextParser(wrapper);
                break;
            case WiredFurniActionEnum.Groups:
                groups = ParseArray(wrapper, reader => ({ id: reader.readInt(), name: reader.readString() }));
                break;
            case WiredFurniActionEnum.WiredUiInputs:
                wiredUiInputs = ParseStrings(wrapper);
                break;
            case WiredFurniActionEnum.ContextMenuOptions:
                contextMenuOptions = ParseArray(wrapper, reader => ({ id: reader.readInt(), name: reader.readString(), forUsers: reader.readBoolean() }));
                break;
            case WiredFurniActionEnum.SpeechVisibility:
                speechVisibilityEnabled = wrapper.readBoolean();
                break;
            case WiredFurniActionEnum.Effects:
                effectIds = ParseArray(wrapper, reader => reader.readInt());
        }
    }
    return { roomVariablesList, furniVariableInfo, userVariableInfo, globalVariableInfo, rulesetVariables, referenceVariablesList, referencePlaceholderList, textPlaceholders, variableLeaderboardContext, groups, wiredUiInputs, contextMenuOptions, speechVisibilityEnabled, effectIds };
};
