/**
 * The name change preview, drawn in the paid name change window's `preview`:
 * - `PaidNameChangePreviewRoom`, in `avatar_room`: the user's figure in a room previewer, turned to
 *   direction 4 and dressed again as the figure changes.
 * - `PaidNameChangePreviewBubble`, in `chat_balloon`: the name to be, as the room's chat bubble in
 *   the user's chat style, saying an ellipsis. It shows while the user is not spectating a room and
 *   the style is in the library, else `name_balloon` holds the name. Outside a room it is said by no
 *   one in the room, with the user's own figure.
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

const FLOOR_TYPE = '301';
const WALL_TYPE = '501';
const LANDSCAPE_TYPE = '1.2';

const BUBBLE_TEXT = '…';

/** The name as the bubble's markup takes it. */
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
        // Outside a room the bubble takes the user's own figure.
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
