/**
 * Everything a chat bubble draws, from its data: the style's bitmaps, the speaker's head or the
 * pet's face, the rasterised text and the size arithmetic (`PooledChatBubble.recreate`, whose
 * result `ChatBubbleFactory.getHistoryLineEntry` draws into a bitmap as well). The live bubble
 * adds its motion to this; the chat history only places it. `maxWidth` is the wrap width the
 * bubble-width setting maps to; `preview` is `getNewChatBubble`'s third argument (the paid name
 * change's bubble, and the port's own preview tools), which gives a forced figure its colour.
 */
import { AvatarGenderType, RoomObjectCategoryEnum, RoomObjectUserType, RoomObjectVariableEnum } from '@nitrodevco/nitro-api';
import { PetFigureData } from '@nitrodevco/nitro-renderer';
import { chatFontSizeScale } from '@nitrodevco/nitro-theme/chat';
import { Rectangle, Texture } from 'pixi.js';
import { useEffect, useMemo, useState } from 'react';

import { buildChatBubbleMarkup, ChatBubbleData, computeChatBubbleLayout, resolveChatBubbleText, scaleChatFontSize, SPEECH_VISIBILITY_COLORS } from '#base/chat';
import { useRoom, useRoomUserByObjectId } from '#base/context/room';
import { useTranslation } from '#base/context/system';
import { useUserStore } from '#base/context/user';
import { LayoutImage, useTextureFromUrl } from '#base/theme';

import { useChatAvatarHead } from './useChatAvatarHead';
import { useChatBackgroundTexture } from './useChatBackgroundTexture';
import { useChatBubbleText } from './useChatBubbleText';
import { useChatPetFace } from './useChatPetFace';
import { useChatStyle } from './useChatStyle';

const EMPTY_LINKS: never[] = [];

const SPEECH_VISIBILITY_INDICATOR = LayoutImage('habbo-free-flow-chat-com/speech_visibility_indicator.png');
const SPEECH_VISIBILITY_SHINE = LayoutImage('habbo-free-flow-chat-com/speech_visibility_indicator_shine.png');

/** `ChatBubbleFactory.getPetImage` draws every pet's head alone except this type's (the cow). */
const FULL_BODY_CHAT_PET_TYPE = 35;

export const useChatBubbleVisual = (data: ChatBubbleData, maxWidth: number, { preview = false }: { preview?: boolean } = {}) => {
    const t = useTranslation();
    const room = useRoom();
    const style = useChatStyle(data.styleId);
    const liveUserData = useRoomUserByObjectId(data.objectId);
    // Flash built the bubble once from the speaker; one who leaves the room keeps their name, head and colour.
    const [ userData, setUserData ] = useState(liveUserData);

    if (liveUserData && (liveUserData !== userData)) setUserData(liveUserData);
    const chatSizePreference = useUserStore(x => x.chatSizePreference);
    // `recreate` read the scale once; the state keeps the mode this bubble was built with.
    const [ builtWithSizePreference ] = useState(chatSizePreference);
    const fontSizeScale = chatFontSizeScale(builtWithSizePreference);
    const displayFontSizeScale = chatFontSizeScale(chatSizePreference);

    const isPet = (userData?.userType === RoomObjectUserType.Pet);
    const userName = data.forcedUserName ?? userData?.name ?? '';
    const figure = data.forcedFigure ?? (isPet ? undefined : userData?.figure);
    const petPosture = isPet ? (room?.getRoomObject(data.objectId, RoomObjectCategoryEnum.Unit)?.model.getValue<string>(RoomObjectVariableEnum.FigurePosture) ?? undefined) : undefined;

    const head = useChatAvatarHead(figure, userData?.gender ?? AvatarGenderType.Male);
    const petFigure = isPet ? userData?.figure : undefined;
    const petHeadOnly = !!petFigure && (new PetFigureData(petFigure).typeId !== FULL_BODY_CHAT_PET_TYPE);
    const pet = useChatPetFace(petFigure, petPosture, { headOnly: petHeadOnly });
    // `ChatBubbleFactory.getNewChatBubble`: the style's icon, else a forced figure's head, a user's head or a pet's face - bots get none.
    const isForced = !!(data.forcedFigure || data.forcedUserName);
    const faceTexture = style?.iconTexture ?? ((isForced || (userData?.userType === RoomObjectUserType.User)) ? head.texture : (isPet ? pet.texture : undefined));
    // A forced item has no colour - the colour layer darkened to black - unless a preview shows a
    // figure; a line the history keeps its speaker for is the speaker's. `forcedColor` beats both.
    const hasOwnColor = !isForced || !!data.keptSpeaker || (preview && !!figure);
    const color = data.forcedColor ?? (hasOwnColor ? ((isPet ? pet.color : head.chestColor) ?? 0xffffff) : 0);

    const text = useMemo(() => resolveChatBubbleText(data, userName, t), [ data, userName, t ]);
    const content = useMemo(() => (style ? buildChatBubbleMarkup(text, userName, data.chatType, style, data.links ?? EMPTY_LINKS, data.hideUsername) : undefined), [ style, text, userName, data.chatType, data.links, data.hideUsername ]);

    const margins = style?.textFieldMargins;
    const wrapWidth = margins ? ((maxWidth - margins.x) - margins.width) : maxWidth;
    const render = useChatBubbleText(content?.markup ?? '', style?.fontFace ?? 'Ubuntu', scaleChatFontSize(style?.fontSize, fontSizeScale), style?.textColor ?? 0, wrapWidth, content?.tableTabs, fontSizeScale);

    const markColor = SPEECH_VISIBILITY_COLORS[data.speechVisibilityColor ?? -1];
    const markTexture = useTextureFromUrl((markColor === undefined) ? '' : SPEECH_VISIBILITY_INDICATOR);
    const markShine = useTextureFromUrl((markColor === undefined) ? '' : SPEECH_VISIBILITY_SHINE);
    const mark = useMemo(() => ((markTexture && markShine && (markColor !== undefined)) ? { texture: markTexture, shine: markShine, color: markColor } : undefined), [ markTexture, markShine, markColor ]);

    const layout = useMemo(() => (style
        ? computeChatBubbleLayout({
                style,
                textWidth: render?.textWidth ?? 0,
                textHeight: render?.textHeight ?? 0,
                lineCount: render?.lineCount ?? 1,
                maxWidth,
                pointerHeight: style.pointerTexture?.height ?? 0,
                faceWidth: faceTexture?.width,
                faceHeight: faceTexture?.height,
                fontSizeScale,
                displayFontSizeScale,
                marked: !!mark,
            })
        : undefined), [ style, render, maxWidth, faceTexture, fontSizeScale, displayFontSizeScale, mark ]);

    const backgroundTexture = useChatBackgroundTexture(style, color);

    // Flash kept the bottom rows of an over-tall head: a sub-frame of the head texture, owned here.
    const shownFaceTexture = useMemo(() => {
        if (!faceTexture || !layout?.face) return undefined;

        if (layout.face.cropTop <= 0) return faceTexture;

        return new Texture({
            source: faceTexture.source,
            frame: new Rectangle(faceTexture.frame.x, faceTexture.frame.y + layout.face.cropTop, faceTexture.width, layout.face.height),
        });
    }, [ faceTexture, layout ]);

    useEffect(() => () => {
        if (shownFaceTexture && (shownFaceTexture !== faceTexture)) shownFaceTexture.destroy(false);
    }, [ shownFaceTexture, faceTexture ]);

    return { style, layout, backgroundTexture, shownFaceTexture, render, content, mark };
};
