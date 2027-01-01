import { RoomGeometryScaleType } from '@nitrodevco/nitro-api';

import { useFurnitureImageTexture } from '#base/hooks';
import { Box, ModalDialog, TemplateWindow, TemplateWindows, ThemeImage, useTemplateFrame } from '#base/theme';

/**
 * What the mystery box held (`mystery_box_reward`): the furni's image at scale 64, facing 90
 * degrees, or an effect's or the club's icon, centred in `bitmap_container` over the achievement star.
 */
export interface FurnitureMysteryBoxRewardViewProps {
    /** The prize's furni class name, for a floor (`s`) or wall (`i`) item. */
    rewardType: string | undefined;
    rewardColorIndex: number;
    /** The picture of a prize that is no furni. */
    rewardIcon: string | undefined;
    onClose: () => void;
}

export const FurnitureMysteryBoxRewardView = ({ rewardType, rewardColorIndex, rewardIcon, onClose }: FurnitureMysteryBoxRewardViewProps) => {
    const frame = useTemplateFrame({ id: 'mystery-box-reward', modal: true, draggable: false, rememberPosition: false, onClose });
    const reward = useFurnitureImageTexture(rewardType, rewardColorIndex, 90, RoomGeometryScaleType.ZoomedIn);

    // The container takes the bitmap's size, then one more across. An icon is under its least size.
    const arrange = ({ find }: TemplateWindows) => {
        const container = find('bitmap_container');

        if (!container || !(rewardIcon || reward.texture)) return;

        if (reward.texture) {
            container.setWidth(reward.width);
            container.setHeight(reward.height);
        }

        container.setWidth(container.width + 1);
    };

    return (
        <ModalDialog>
            <TemplateWindow
                id="habbo-room-ui-com/mystery_box_reward"
                frame={frame}
                arrange={arrange}
                bindings={{
                    bitmap_container: {
                        children: (rewardIcon || reward.texture) && (
                            <Box layout={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
                                {rewardIcon
                                    ? <ThemeImage src={rewardIcon} />
                                    : (
                                            <ThemeImage
                                                texture={reward.texture}
                                                width={reward.width}
                                                height={reward.height}
                                            />
                                        )}
                            </Box>
                        ),
                    },
                    close_button: { onPointerTap: onClose },
                }}
            />
        </ModalDialog>
    );
};
