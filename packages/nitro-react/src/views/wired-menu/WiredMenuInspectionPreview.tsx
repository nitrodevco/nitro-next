/**
 * The inspection tab's preview (`VariableHolderPreviewer`): an instruction to pick something, the
 * globals' placeholder, or the inspected furni, avatar or pet. The object is drawn by code into
 * `preview_border`; the layout's widgets and bitmap stay hidden.
 */
import { AvatarGenderType, RoomGeometryScaleType, RoomObjectCategoryEnum, RoomObjectUserType } from '@nitrodevco/nitro-api';

import { AvatarImage } from '#base/components/AvatarImage';
import { useRoomUserByObjectId } from '#base/context/room';
import { WiredInspectionPreview } from '#base/context/wired';
import { useChatPetFace, useRoomFurnitureImageTexture } from '#base/hooks';
import { Box, ThemeImage } from '#base/theme';

/**
 * A furni is drawn at half size when it is at least as wide as `preview_container` (150 x 274) less
 * 6, or taller than its height less 6.
 */
const ZOOM_WIDTH = 150 - 6;
const ZOOM_HEIGHT = 274 - 6;

const FurniPreview = ({ objectId }: { objectId: number }) => {
    const texture = useRoomFurnitureImageTexture(Math.abs(objectId), (objectId < 0) ? RoomObjectCategoryEnum.Wall : RoomObjectCategoryEnum.Floor);

    if (!texture) return null;

    const { width, height } = texture;
    const zoom = ((width >= ZOOM_WIDTH) || (height > ZOOM_HEIGHT)) ? 0.5 : 1;

    return (
        <ThemeImage
            texture={texture}
            scale={zoom}
        />
    );
};

const PetPreview = ({ figure, posture }: { figure: string; posture: string }) => {
    const { texture } = useChatPetFace(figure, posture, { scale: RoomGeometryScaleType.ZoomedIn, direction: 2 });

    if (!texture) return null;

    return <ThemeImage texture={texture} />;
};

/** A pet, or a user, bot or rentable bot. */
const UserPreview = ({ userIndex }: { userIndex: number }) => {
    const userData = useRoomUserByObjectId(userIndex);

    if (!userData) return null;

    switch (Number(userData.userType)) {
        case Number(RoomObjectUserType.User):
        case Number(RoomObjectUserType.Bot):
        case Number(RoomObjectUserType.RentableBot):
            return (
                <AvatarImage
                    figure={userData.figure}
                    gender={userData.gender ?? AvatarGenderType.Male}
                    cropped
                    direction={2}
                />
            );
        case Number(RoomObjectUserType.Pet):
            return (
                <PetPreview
                    figure={userData.figure}
                    posture={userData.petPosture}
                />
            );
        default:
            return null;
    }
};

export interface WiredMenuInspectionPreviewProps {
    preview: WiredInspectionPreview;
}

/** The inspected furni or user, centred in `preview_border` (what goes into its `children`). */
export const WiredMenuInspectionPreview = ({ preview }: WiredMenuInspectionPreviewProps) => {
    if ((preview.kind !== 'furni') && (preview.kind !== 'user')) return null;

    return (
        <Box
            eventMode="none"
            layout={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}
        >
            {(preview.kind === 'furni') && (
                <FurniPreview
                    key={preview.objectId}
                    objectId={preview.objectId}
                />
            )}
            {(preview.kind === 'user') && (
                <UserPreview
                    key={preview.userIndex}
                    userIndex={preview.userIndex}
                />
            )}
        </Box>
    );
};
