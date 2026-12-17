/**
 * The action boxes - Flash's `actiontypes.ActionTypes`, the holder `UserDefinedRoomEventsCtrl`
 * asks for the element serving an `ActionDefinition`'s code (`getElementByCode`, which also
 * answers to an element's `negativeCode`). One `defineWiredElement(definition, View)` per Flash
 * element class, in the order `ActionTypes` pushes them; an element with `INPUTS_TYPE_NONE` is
 * registered without a view.
 *
 * A code with no entry here opens nothing, the way Flash's `createWindow` gives up on a null element.
 *
 * This file imports views, so it is kept out of the `#base/wired` barrel (see
 * `WiredElementRegistry`); inside `src/wired`, import by relative path.
 */
import { AdjustClockView } from '#base/views/wired-setup/elements/action/AdjustClockView';
import { BotChangeFigureView } from '#base/views/wired-setup/elements/action/BotChangeFigureView';
import { BotFollowAvatarView } from '#base/views/wired-setup/elements/action/BotFollowAvatarView';
import { BotGiveHandItemView } from '#base/views/wired-setup/elements/action/BotGiveHandItemView';
import { BotMoveView } from '#base/views/wired-setup/elements/action/BotMoveView';
import { BotTalkDirectToAvatarView, BotTalkView } from '#base/views/wired-setup/elements/action/BotTalkView';
import { BotTeleportView } from '#base/views/wired-setup/elements/action/BotTeleportView';
import { ChangeVariableView } from '#base/views/wired-setup/elements/action/ChangeVariableView';
import { ChatView } from '#base/views/wired-setup/elements/action/ChatView';
import { CancelTransactionView } from '#base/views/wired-setup/elements/action/chests/CancelTransactionView';
import { GiveCurrencyFromChestView } from '#base/views/wired-setup/elements/action/chests/GiveCurrencyFromChestView';
import { GiveItemsFromChestView } from '#base/views/wired-setup/elements/action/chests/GiveItemsFromChestView';
import { InitiateTransactionView } from '#base/views/wired-setup/elements/action/chests/InitiateTransactionView';
import { ShakeCinematicCameraView, StopCinematicCameraView, ZoomCinematicCameraView } from '#base/views/wired-setup/elements/action/CinematicCameraActionsView';
import { ClickSettingsView } from '#base/views/wired-setup/elements/action/ClickSettingsView';
import { ControlCinematicCameraView } from '#base/views/wired-setup/elements/action/ControlCinematicCameraView';
import { ControlClockView } from '#base/views/wired-setup/elements/action/ControlClockView';
import { FreezeUserView } from '#base/views/wired-setup/elements/action/FreezeUserView';
import { GiveEffectView } from '#base/views/wired-setup/elements/action/GiveEffectView';
import { GiveRewardView } from '#base/views/wired-setup/elements/action/GiveRewardView';
import { GiveScoreToPredefinedTeamView } from '#base/views/wired-setup/elements/action/GiveScoreToPredefinedTeamView';
import { GiveScoreView } from '#base/views/wired-setup/elements/action/GiveScoreView';
import { GiveVariableView } from '#base/views/wired-setup/elements/action/GiveVariableView';
import { InviteToGroupView, RemoveFromGroupView } from '#base/views/wired-setup/elements/action/GroupMembershipActionsView';
import { JoinTeamView } from '#base/views/wired-setup/elements/action/JoinTeamView';
import { KickFromRoomView } from '#base/views/wired-setup/elements/action/KickFromRoomView';
import { MoveAsGroupView } from '#base/views/wired-setup/elements/action/MoveAsGroupView';
import { MoveCinematicCameraView } from '#base/views/wired-setup/elements/action/MoveCinematicCameraView';
import { MoveFurniToView } from '#base/views/wired-setup/elements/action/MoveFurniToView';
import { MoveFurniView } from '#base/views/wired-setup/elements/action/MoveFurniView';
import { MoveToDirectionView } from '#base/views/wired-setup/elements/action/MoveToDirectionView';
import { MoveTowardsView } from '#base/views/wired-setup/elements/action/MoveTowardsView';
import { MoveUserToFurniView } from '#base/views/wired-setup/elements/action/MoveUserToFurniView';
import { MoveUserView } from '#base/views/wired-setup/elements/action/MoveUserView';
import { MuteUserView } from '#base/views/wired-setup/elements/action/MuteUserView';
import { OverrideHeightView } from '#base/views/wired-setup/elements/action/OverrideHeightView';
import { PlaceFurniView } from '#base/views/wired-setup/elements/action/PlaceFurniView';
import { PlayCinematicEffectView } from '#base/views/wired-setup/elements/action/PlayCinematicEffectView';
import { PlayTraxSoundView } from '#base/views/wired-setup/elements/action/PlayTraxSoundView';
import { ProgressAchievementView } from '#base/views/wired-setup/elements/action/ProgressAchievementView';
import { ProgressRewardTrackView } from '#base/views/wired-setup/elements/action/ProgressRewardTrackView';
import { RelativeFurniMoveView } from '#base/views/wired-setup/elements/action/RelativeFurniMoveView';
import { RemoveVariableView } from '#base/views/wired-setup/elements/action/RemoveVariableView';
import { ResetRewardTrackView } from '#base/views/wired-setup/elements/action/ResetRewardTrackView';
import { SendLinkDataframeView } from '#base/views/wired-setup/elements/action/SendLinkDataframeView';
import { SendLinkMessageView } from '#base/views/wired-setup/elements/action/SendLinkMessageView';
import { SendSignalView } from '#base/views/wired-setup/elements/action/SendSignalView';
import { SetDarknessView } from '#base/views/wired-setup/elements/action/SetDarknessView';
import { SetFurniAltitudeView } from '#base/views/wired-setup/elements/action/SetFurniAltitudeView';
import { SetFurniHighlightView } from '#base/views/wired-setup/elements/action/SetFurniHighlightView';
import { SetFurniStateToView } from '#base/views/wired-setup/elements/action/SetFurniStateToView';
import { SetFurniTransparencyView } from '#base/views/wired-setup/elements/action/SetFurniTransparencyView';
import { SetPetNameView } from '#base/views/wired-setup/elements/action/SetPetNameView';
import { ShowCinematicSpeechView } from '#base/views/wired-setup/elements/action/ShowCinematicSpeechView';
import { SpeechVisibilityView } from '#base/views/wired-setup/elements/action/SpeechVisibilityView';
import { TeleportView } from '#base/views/wired-setup/elements/action/TeleportView';
import { ToggleFurniStateView } from '#base/views/wired-setup/elements/action/ToggleFurniStateView';
import { GiveSandboxEffectView, GiveUserEffectView } from '#base/views/wired-setup/elements/action/UserEffectActionsView';
import { UserWalkToFurniView } from '#base/views/wired-setup/elements/action/UserWalkToFurniView';
import { HideWiredUiView, ShowWiredUiView } from '#base/views/wired-setup/elements/action/WiredUiActionsView';
import { WriteToLogsView } from '#base/views/wired-setup/elements/action/WriteToLogsView';

import { defineWiredElement, type WiredElementEntry } from '../../WiredElement';
import { adjustClockAction } from './AdjustClock';
import { botChangeFigureAction } from './BotChangeFigure';
import { botFollowAvatarAction } from './BotFollowAvatar';
import { botGiveHandItemAction } from './BotGiveHandItem';
import { botMoveAction } from './BotMove';
import { botTalkAction } from './BotTalk';
import { botTalkDirectToAvatarAction } from './BotTalkDirectToAvatar';
import { botTeleportAction } from './BotTeleport';
import { callAnotherStackAction } from './CallAnotherStack';
import { changeVariableAction } from './ChangeVariable';
import { chaseAction } from './Chase';
import { chatAction } from './Chat';
import { cancelTransactionAction } from './chests/CancelTransaction';
import { giveCurrencyFromChestAction } from './chests/GiveCurrencyFromChest';
import { giveItemsFromChestAction } from './chests/GiveItemsFromChest';
import { initiateTransactionAction } from './chests/InitiateTransaction';
import { shakeCinematicCameraAction, stopCinematicCameraAction, zoomCinematicCameraAction } from './CinematicCameraActions';
import { clickSettingsAction } from './ClickSettings';
import { controlCinematicCameraAction } from './ControlCinematicCamera';
import { controlClockAction } from './ControlClock';
import { fleeAction } from './Flee';
import { closeCinematicSpeechAction, followCinematicCameraAction } from './FollowCinematicCamera';
import { freezeUserAction } from './FreezeUser';
import { giveEffectAction } from './GiveEffect';
import { giveRewardAction } from './GiveReward';
import { giveScoreAction } from './GiveScore';
import { giveScoreToPredefinedTeamAction } from './GiveScoreToPredefinedTeam';
import { giveVariableAction } from './GiveVariable';
import { inviteToGroupAction, removeFromGroupAction } from './GroupMembershipActions';
import { joinTeamAction } from './JoinTeam';
import { kickFromRoomAction } from './KickFromRoom';
import { leaveTeamAction } from './LeaveTeam';
import { moveAsGroupAction } from './MoveAsGroup';
import { moveCinematicCameraAction } from './MoveCinematicCamera';
import { moveFurniAction } from './MoveFurni';
import { moveFurniToAction } from './MoveFurniTo';
import { moveFurniToFurniAction } from './MoveFurniToFurni';
import { moveFurniToUserAction } from './MoveFurniToUser';
import { moveToDirectionAction } from './MoveToDirection';
import { moveTowardsAction } from './MoveTowards';
import { moveUserAction } from './MoveUser';
import { moveUserToFurniAction } from './MoveUserToFurni';
import { muteUserAction } from './MuteUser';
import { overrideHeightAction } from './OverrideHeight';
import { placeFurniAction } from './PlaceFurni';
import { playCinematicEffectAction } from './PlayCinematicEffect';
import { playTraxSoundAction } from './PlayTraxSound';
import { progressAchievementAction } from './ProgressAchievement';
import { progressRewardTrackAction } from './ProgressRewardTrack';
import { relativeFurniMoveAction } from './RelativeFurniMove';
import { removeFurniAction } from './RemoveFurni';
import { removeVariableAction } from './RemoveVariable';
import { resetRewardTrackAction } from './ResetRewardTrack';
import { resetTimersAction } from './ResetTimers';
import { sendLinkDataframeAction } from './SendLinkDataframe';
import { sendLinkMessageAction } from './SendLinkMessage';
import { sendSignalAction } from './SendSignal';
import { setDarknessAction } from './SetDarkness';
import { setFurniAltitudeAction } from './SetFurniAltitude';
import { setFurniHighlightAction } from './SetFurniHighlight';
import { setFurniStateToAction } from './SetFurniStateTo';
import { setFurniTransparencyAction } from './SetFurniTransparency';
import { setPetNameAction } from './SetPetName';
import { showCinematicSpeechAction } from './ShowCinematicSpeech';
import { speechVisibilityAction } from './SpeechVisibility';
import { teleportAction } from './Teleport';
import { teleportToRoomAction } from './TeleportToRoom';
import { toggleFurniStateAction } from './ToggleFurniState';
import { toggleToRandomStateAction } from './ToggleToRandomState';
import { unfreezeUserAction } from './UnfreezeUser';
import { giveSandboxEffectAction, giveUserEffectAction } from './UserEffectActions';
import { userWalkToFurniAction } from './UserWalkToFurni';
import { hideWiredUiAction, showWiredUiAction } from './WiredUiActions';
import { writeToLogsAction } from './WriteToLogs';

export const actionElements: WiredElementEntry[] = [
    defineWiredElement(toggleFurniStateAction, ToggleFurniStateView),
    defineWiredElement(resetTimersAction),
    defineWiredElement(setFurniStateToAction, SetFurniStateToView),
    defineWiredElement(moveFurniAction, MoveFurniView),
    defineWiredElement(giveScoreAction, GiveScoreView),
    defineWiredElement(chatAction, ChatView),
    defineWiredElement(teleportAction, TeleportView),
    defineWiredElement(joinTeamAction, JoinTeamView),
    defineWiredElement(leaveTeamAction),
    defineWiredElement(chaseAction),
    defineWiredElement(fleeAction),
    defineWiredElement(moveToDirectionAction, MoveToDirectionView),
    defineWiredElement(giveScoreToPredefinedTeamAction, GiveScoreToPredefinedTeamView),
    defineWiredElement(toggleToRandomStateAction),
    defineWiredElement(moveFurniToAction, MoveFurniToView),
    defineWiredElement(giveRewardAction, GiveRewardView),
    defineWiredElement(callAnotherStackAction),
    defineWiredElement(kickFromRoomAction, KickFromRoomView),
    defineWiredElement(muteUserAction, MuteUserView),
    defineWiredElement(botTeleportAction, BotTeleportView),
    defineWiredElement(botMoveAction, BotMoveView),
    defineWiredElement(setPetNameAction, SetPetNameView),
    defineWiredElement(botTalkAction, BotTalkView),
    defineWiredElement(botGiveHandItemAction, BotGiveHandItemView),
    defineWiredElement(botFollowAvatarAction, BotFollowAvatarView),
    defineWiredElement(botChangeFigureAction, BotChangeFigureView),
    defineWiredElement(botTalkDirectToAvatarAction, BotTalkDirectToAvatarView),
    defineWiredElement(controlClockAction, ControlClockView),
    defineWiredElement(setFurniAltitudeAction, SetFurniAltitudeView),
    defineWiredElement(sendSignalAction, SendSignalView),
    defineWiredElement(freezeUserAction, FreezeUserView),
    defineWiredElement(unfreezeUserAction),
    defineWiredElement(relativeFurniMoveAction, RelativeFurniMoveView),
    defineWiredElement(moveFurniToFurniAction),
    defineWiredElement(moveFurniToUserAction),
    defineWiredElement(adjustClockAction, AdjustClockView),
    defineWiredElement(giveVariableAction, GiveVariableView),
    defineWiredElement(removeVariableAction, RemoveVariableView),
    defineWiredElement(changeVariableAction, ChangeVariableView),
    defineWiredElement(moveUserAction, MoveUserView),
    defineWiredElement(moveUserToFurniAction, MoveUserToFurniView),
    defineWiredElement(userWalkToFurniAction, UserWalkToFurniView),
    defineWiredElement(teleportToRoomAction),
    defineWiredElement(giveCurrencyFromChestAction, GiveCurrencyFromChestView),
    defineWiredElement(giveItemsFromChestAction, GiveItemsFromChestView),
    defineWiredElement(initiateTransactionAction, InitiateTransactionView),
    defineWiredElement(cancelTransactionAction, CancelTransactionView),
    defineWiredElement(writeToLogsAction, WriteToLogsView),
    defineWiredElement(progressAchievementAction, ProgressAchievementView),
    defineWiredElement(giveEffectAction, GiveEffectView),
    defineWiredElement(overrideHeightAction, OverrideHeightView),
    defineWiredElement(clickSettingsAction, ClickSettingsView),
    defineWiredElement(placeFurniAction, PlaceFurniView),
    defineWiredElement(removeFurniAction),
    defineWiredElement(moveAsGroupAction, MoveAsGroupView),
    defineWiredElement(moveTowardsAction, MoveTowardsView),
    defineWiredElement(speechVisibilityAction, SpeechVisibilityView),
    defineWiredElement(giveUserEffectAction, GiveUserEffectView),
    defineWiredElement(giveSandboxEffectAction, GiveSandboxEffectView),
    defineWiredElement(playTraxSoundAction, PlayTraxSoundView),
    defineWiredElement(progressRewardTrackAction, ProgressRewardTrackView),
    defineWiredElement(resetRewardTrackAction, ResetRewardTrackView),
    defineWiredElement(setFurniTransparencyAction, SetFurniTransparencyView),
    defineWiredElement(setFurniHighlightAction, SetFurniHighlightView),
    defineWiredElement(sendLinkMessageAction, SendLinkMessageView),
    defineWiredElement(sendLinkDataframeAction, SendLinkDataframeView),
    defineWiredElement(inviteToGroupAction, InviteToGroupView),
    defineWiredElement(removeFromGroupAction, RemoveFromGroupView),
    defineWiredElement(controlCinematicCameraAction, ControlCinematicCameraView),
    defineWiredElement(stopCinematicCameraAction, StopCinematicCameraView),
    defineWiredElement(shakeCinematicCameraAction, ShakeCinematicCameraView),
    defineWiredElement(moveCinematicCameraAction, MoveCinematicCameraView),
    defineWiredElement(followCinematicCameraAction),
    defineWiredElement(zoomCinematicCameraAction, ZoomCinematicCameraView),
    defineWiredElement(closeCinematicSpeechAction),
    defineWiredElement(playCinematicEffectAction, PlayCinematicEffectView),
    defineWiredElement(showCinematicSpeechAction, ShowCinematicSpeechView),
    defineWiredElement(setDarknessAction, SetDarknessView),
    defineWiredElement(showWiredUiAction, ShowWiredUiView),
    defineWiredElement(hideWiredUiAction, HideWiredUiView),
];
