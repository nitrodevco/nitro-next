import { AvatarGenderType } from '@nitrodevco/nitro-api';

import { AVATAR_FACE_SIZE, AvatarFaceImage } from '#base/components';
import { useConfigBoolean } from '#base/context/system';
import { Box } from '#base/theme';
import { GroupBadgeImage } from '#base/views/shared/GroupBadgeImage';

/** The size of the `face` bitmap's slot. */
const FACE_SIZE = 20;

export interface FriendListFaceProps {
    figure: string;
    gender?: AvatarGenderType;
    /** A group chat's entry: its `figure` is the group's badge code. */
    groupBadge?: boolean;
}

/**
 * An entry's face in its 20x20 bitmap: the `h` head at half size with `zoom.enabled`, `sh` at full
 * size without. A group friend shows the group badge at half size.
 */
export const FriendListFace = ({ figure, gender = AvatarGenderType.Unisex, groupBadge = false }: FriendListFaceProps) => {
    const zoom = useConfigBoolean('zoom.enabled');
    const scale = zoom ? 0.5 : 1;

    if (groupBadge) {
        return (
            <GroupBadgeImage
                badgeCode={figure}
                zoom={0.5}
                layout={{ position: 'absolute', left: 0, top: 0, width: FACE_SIZE, height: FACE_SIZE }}
            />
        );
    }

    return (
        <Box layout={{ position: 'absolute', left: 0, top: 0, width: FACE_SIZE, height: FACE_SIZE, overflow: 'hidden' }}>
            <AvatarFaceImage
                figure={figure}
                gender={gender}
                direction={2}
                scale={scale}
                layout={{ position: 'absolute', left: 0, top: Math.trunc((FACE_SIZE - (AVATAR_FACE_SIZE * scale)) / 2) }}
            />
        </Box>
    );
};
