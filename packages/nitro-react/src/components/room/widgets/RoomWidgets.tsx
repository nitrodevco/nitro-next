import { Box } from '#base/theme';

import { RoomBotSkillConfigurationWidget } from './bot-skills/RoomBotSkillConfigurationWidget';
import { RoomChatWidget } from './chat/RoomChatWidget';
import { RoomFurniChooserWidget } from './chooser/RoomFurniChooserWidget';
import { RoomUserChooserWidget } from './chooser/RoomUserChooserWidget';
import { CinematicCameraWidget } from './cinematic/CinematicCameraWidget';
import { CinematicSkipWidget } from './cinematic/CinematicSkipWidget';
import { CustomUserNotificationWidget } from './custom-user-notification/CustomUserNotificationWidget';
import { RoomDoorbellWidget } from './doorbell/RoomDoorbellWidget';
import { FloorPlanEditorWidget } from './floor-plan-editor/FloorPlanEditorWidget';
import { RoomFriendRequestWidget } from './friend-request/RoomFriendRequestWidget';
import { RoomFurnitureWidgets } from './furniture';
import { FurnitureLabelWidget } from './furniture-label';
import { RoomObjectInfostandWidget, RoomTeleportRelinkWidget } from './object-infostand';
import { RoomObjectMenuWidget } from './object-menu';
import { RoomBreedingResultWidget } from './pets/RoomBreedingResultWidget';
import { RoomNestBreedingSuccessWidget } from './pets/RoomNestBreedingSuccessWidget';
import { RoomNestBreedingWidget } from './pets/RoomNestBreedingWidget';
import { RoomPetBreedMenuWidget } from './pets/RoomPetBreedMenuWidget';
import { RoomPetRenameWidget } from './pets/RoomPetRenameWidget';
import { RoomPlantBreedingWidget } from './pets/RoomPlantBreedingWidget';
import { RoomPollWidget } from './poll/RoomPollWidget';
import { RoomQuizWidget } from './quiz/RoomQuizWidget';
import { RoomAdWidget } from './room-ad/RoomAdWidget';
import { RoomInfoWidget } from './room-info/RoomInfoWidget';
import { RoomThumbnailCameraWidget } from './room-thumbnail-camera/RoomThumbnailCameraWidget';
import { RoomToolsWidget } from './room-tools/RoomToolsWidget';
import { RoomSpectatorModeWidget } from './spectator/RoomSpectatorModeWidget';
import { StarterRoomCameraWidget } from './starter-room-camera/StarterRoomCameraWidget';
import { VariableLeaderboardWidget } from './variable-leaderboard';

/**
 * Every widget mounted over the room canvas while a room is open. Each returns null until it
 * has something to show.
 */
export const RoomWidgets = () => {
    return (
        <>
            {/* Under everything else: the frame that is part of the room view itself. */}
            <RoomSpectatorModeWidget />
            {/* Added to the room view once wired takes the camera. */}
            <CinematicCameraWidget />
            {/* The WIRED leaderboard panels, among the same background widgets. */}
            <VariableLeaderboardWidget />
            {/* The WIRED labels over their furni, under the rest of the room UI. */}
            <FurnitureLabelWidget />
            <RoomChatWidget />
            {/* The button alone lies over the chat; the rest of its window is under it. */}
            <CinematicSkipWidget />
            <RoomObjectMenuWidget />
            <RoomFurnitureWidgets />
            <RoomToolsWidget />
            <RoomDoorbellWidget />
            <RoomPollWidget />
            <RoomQuizWidget />
            <CustomUserNotificationWidget />
            <RoomFriendRequestWidget />
            <RoomInfoWidget />
            <RoomThumbnailCameraWidget />
            <StarterRoomCameraWidget />
            <FloorPlanEditorWidget />
            <RoomBotSkillConfigurationWidget />
            <RoomPetBreedMenuWidget />
            <RoomPlantBreedingWidget />
            <RoomNestBreedingWidget />
            <RoomBreedingResultWidget />
            <RoomNestBreedingSuccessWidget />
            <RoomPetRenameWidget />
            <RoomTeleportRelinkWidget />
            <RoomAdWidget />
            <RoomUserChooserWidget />
            <RoomFurniChooserWidget />
            <Box layout={{ position: 'absolute', right: 4, bottom: 58 }}>
                <RoomObjectInfostandWidget />
            </Box>
        </>
    );
};
