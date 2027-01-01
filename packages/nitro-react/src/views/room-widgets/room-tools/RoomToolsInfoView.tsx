/**
 * The card that slides in beside the tool column when a room is entered (`RoomToolsInfoCtrl`, layout
 * `room_tools_info`): the room's name, its owner and two tags. A click anywhere on it puts it away,
 * and a click on a tag searches for it too. The widget owns the timer that puts it away after
 * `room.enter.info.collapse.delay`.
 *
 * The slide is `left` as a percentage of the card's own width (the outer box is as wide as the
 * card), so nothing is measured.
 */
import { useState } from 'react';

import { motionEaseOutRate1, useTween } from '#base/hooks';
import { Box, TemplateWindow } from '#base/theme';

import { ROOM_TOOLS_BOTTOM } from './roomToolsGeometry';

export interface RoomToolsInfoViewProps {
    roomName: string;
    /** Already worded by the caller: the owner's name, or that this is a public room. */
    ownerLine: string;
    /** At most the first two are shown, as the layout has room for two. */
    tags: string[];
    /** Where the card starts, measured from the left edge: clear of the tool column. */
    left: number;
    /** Shown or put away; the card slides between the two and draws nothing once it is away. */
    open: boolean;
    onSelectTag: (tag: string) => void;
    onPress: () => void;
}

const INFO_TEMPLATE = 'habbo-room-ui-com/room_tools_info_xml';

/** A longer tag is cut. */
const MAX_TAG_LENGTH = 16;

const TAG_COLOR_HOVER = 4696294;
const TAG_COLOR = 1800619;

const SLIDE_DURATION_MS = 100;

const trimTag = (tag: string) => ((tag.length > MAX_TAG_LENGTH) ? `${tag.substring(0, MAX_TAG_LENGTH)}...` : tag);

export const RoomToolsInfoView = ({ roomName, ownerLine, tags, left, open, onSelectTag, onPress }: RoomToolsInfoViewProps) => {
    const [ hoveredTag, setHoveredTag ] = useState(-1);
    // Mounts away, then slides in.
    const shown = useTween(open ? 1 : 0, SLIDE_DURATION_MS, motionEaseOutRate1, 0);

    if (!open && (shown === 0)) return null;

    const tagBindings = (index: number) => {
        const tag = tags[index];
        const name = `tag${index + 1}`;

        return {
            [`${name}_border`]: { visible: tag !== undefined },
            [name]: { caption: (tag !== undefined) ? `#${trimTag(tag)}` : '', setCaptionAfterBuild: true, color: (hoveredTag === index) ? TAG_COLOR_HOVER : TAG_COLOR },
            [`${name}_region`]: {
                onPointerTap: () => tag !== undefined && onSelectTag(tag),
                onPointerOver: () => setHoveredTag(index),
                onPointerOut: () => setHoveredTag(current => ((current === index) ? -1 : current)),
            },
        };
    };

    return (
        <Box layout={{ position: 'absolute', left, bottom: ROOM_TOOLS_BOTTOM, flexDirection: 'row' }}>
            <Box layout={{ position: 'relative', left: `${(shown - 1) * 100}%`, flexShrink: 0 }}>
                <TemplateWindow
                    id={INFO_TEMPLATE}
                    bindings={{
                        '': { onPointerTap: onPress },
                        room_name: { caption: roomName },
                        room_owner: { caption: ownerLine },
                        ...tagBindings(0),
                        ...tagBindings(1),
                    }}
                />
            </Box>
        </Box>
    );
};
