/**
 * Build 128's name change preview (`_unmatched/UnknownClass_4a83c7`), drawn in the paid name change
 * window's `preview`:
 *
 * - `PaidNameChangePreviewRoom`, in `avatar_room`: the user's figure in the widget's room previewer
 *   (`RoomPreviewerWidget`, normal scale, zoom 1) with its walls and floor shown, floor 301, wall
 *   501 and landscape 1.2, turned to direction 4 - dressed again as the figure changes (`update`).
 * - `PaidNameChangePreviewBubble`, in `chat_balloon`: the name to be, said as the room's chat bubble
 *   in the user's chat style (`RoomUI.unk_80cb9a`, `HabboFreeFlowChat.unk_80cb9a`): an ellipsis
 *   spoken under that name - escaped, as it goes into the bubble's markup - no wider than the room's
 *   bubble width or `chat_balloon`, its pointer at its middle (`repositionPointer(width >> 1)`), drawn
 *   at the bottom centre of `chat_balloon` (its `pivot_point`). The window shows it only while the
 *   user is in a room they are not spectating and the style is in the library; else `name_balloon`
 *   holds the name. Build 136 shows it outside a room too: said by no one in the room, with the
 *   user's own figure (`ChatItem`'s forced figure, its colour the figure's - `getNewChatBubble`).
 */
import { RoomChatTypeEnum } from '@nitrodevco/nitro-api';
import { chatBubbleWidthFromSetting } from '@nitrodevco/nitro-theme/chat';
import { Sprite } from 'pixi.js';
import { useEffect, useMemo, useState } from 'react';

import { ChatBubbleData } from '#base/chat';
import { RoomPreviewer, RoomPreviewerHandle } from '#base/components';
import { useOwnRoomObjectId, useRoom } from '#base/context/room';
import { useOwnUserFigure, useOwnUserGender, useUserStore } from '#base/context/user';
import { useChatBubbleVisual } from '#base/hooks';
import { useTemplateWindowRect } from '#base/theme';
import { ChatBubbleBody } from '#base/views/room-widgets/chat/ChatBubbleBody';

/** The preview's own room: the collectibles previews use 1001 to 1003. */
const PREVIEW_ROOM_ID = 1004;

/** `update`'s `updateObjectRoom("301", "501", "1.2")`. */
const FLOOR_TYPE = '301';
const WALL_TYPE = '501';
const LANDSCAPE_TYPE = '1.2';

/** `unk_80cb9a`'s line: an ellipsis. */
const BUBBLE_TEXT = '…';

/** `unk_80cb9a`: the name as the bubble's markup takes it. */
const escapeName = (name: string) => name.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export const PaidNameChangePreviewRoom = () => {
    const figure = useOwnUserFigure();
    const gender = useOwnUserGender();
    const [ previewer, setPreviewer ] = useState<RoomPreviewerHandle | null>(null);

    useEffect(() => {
        if (!previewer?.room || !figure) return;

        previewer.room.updateRoomPlaneType(FLOOR_TYPE, WALL_TYPE, LANDSCAPE_TYPE);
        previewer.updateAvatar(figure, gender, 0);
    }, [ previewer, figure, gender ]);

    return (
        <RoomPreviewer
            onReady={setPreviewer}
            roomId={PREVIEW_ROOM_ID}
            scale={1}
            showWalls
            showFloor
            disposesRoom
            layout={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
        />
    );
};

export interface PaidNameChangePreviewBubbleProps {
    name: string;
    styleId: number;
}

export const PaidNameChangePreviewBubble = ({ name, styleId }: PaidNameChangePreviewBubbleProps) => {
    const rect = useTemplateWindowRect();
    const objectId = useOwnRoomObjectId();
    const inRoom = !!useRoom();
    const ownFigure = useOwnUserFigure();
    const roomBubbleWidth = useUserStore(x => x.chatBubbleWidth);
    const data = useMemo<ChatBubbleData>(() => ({
        id: 0,
        roomId: 0,
        objectId,
        text: BUBBLE_TEXT,
        chatType: RoomChatTypeEnum.Speak,
        styleId,
        links: [],
        userLocation: undefined,
        timestamp: 0,
        extraParam: 0,
        forcedUserName: escapeName(name),
        // `unk_80cb9a` with no room session: the user's own figure.
        forcedFigure: inRoom ? undefined : (ownFigure || undefined),
    }), [ objectId, styleId, name, inRoom, ownFigure ]);
    const boxWidth = rect?.width ?? 0;
    const { style, layout, backgroundTexture, shownFaceTexture, render } = useChatBubbleVisual(data, Math.min(chatBubbleWidthFromSetting(roomBubbleWidth), boxWidth), { preview: true });

    if (!rect || !style || !layout || !backgroundTexture) return null;

    const width = Math.round(layout.bubbleWidth);
    const height = Math.round(layout.bubbleHeight);
    const aimPointer = (pointer: Sprite | null) => {
        if (!pointer || (layout.pointerY === undefined)) return;

        pointer.x = Math.max(layout.pointerMarginLeft, Math.min(layout.width - layout.pointerMarginRight, width >> 1));
        pointer.y = layout.pointerY;
    };

    return (
        <pixiContainer
            x={(boxWidth - width) >> 1}
            y={rect.height - height}
            eventMode="none"
        >
            <ChatBubbleBody
                style={style}
                layout={layout}
                backgroundTexture={backgroundTexture}
                shownFaceTexture={shownFaceTexture}
                render={render}
                pointerRef={aimPointer}
            />
        </pixiContainer>
    );
};
