import { IRoomObjectNameData } from '@nitrodevco/nitro-api';

import { LayoutImage, TemplateWindow } from '#base/theme';

/**
 * The name bubble over a hovered user (`UserNameView`, layout `avatar_info_widget`). The
 * relationship icon is hidden when none is passed: the name data this view gets does not carry it.
 */
export interface InfoBubbleNameViewProps {
    nameData: IRoomObjectNameData;
    /** `0xAARRGGBB`, over the layout's. */
    color?: number;
    /** The `relationship_status_*` image of a friend's relationship. */
    relationshipIcon?: string;
}

export const InfoBubbleNameView = ({ nameData, color = undefined, relationshipIcon = undefined }: InfoBubbleNameViewProps) => {
    if (!nameData) return null;

    return (
        <TemplateWindow
            id="habbo-room-ui-com/avatar_info_widget"
            bindings={{
                ...((color !== undefined) && { '': { color } }),
                name: { caption: nameData.name, setCaptionAfterBuild: true },
                relationship_status: relationshipIcon ? { visible: true, asset: LayoutImage(`habbo-window-manager-com/${relationshipIcon}`) } : { visible: false },
                change_name_container: { visible: false },
            }}
        />
    );
};
