import { AvatarEditorCategory } from '@nitrodevco/nitro-api';
import {
    AvatarEffectActivatedMessage,
    AvatarEffectExpiredMessage,
    AvatarEffectMessage,
    AvatarEffectSelectedMessage,
    FigureSetIdsEventMessage,
    HotLooksMessage,
    UserNftWardrobeMessage,
    UserNftWardrobeSelectionMessage,
    WardrobeMessage,
} from '@nitrodevco/nitro-packets';

import { avatarEditorStore, AvatarEditorWardrobeOutfit, DEFAULT_WARDROBE_SLOTS, normalizeGender, WARDROBE_SLOTS_KEY } from '#base/context/avatar-editor';
import { WebSocketConnection } from '#base/context/communication';
import { roomStore } from '#base/context/room';
import { configInteger } from '#base/context/system';

import { on, subscribeAll } from '../packetSubscriptions';

/**
 * Feeds the avatar editor from the server. All of it lands in the one app-wide editor store, so it
 * is fetched once and is still there the next time the window opens. The effect the preview wears
 * follows the server's effect messages.
 */
export const registerAvatarEditorHandlers = ({ subscribe }: WebSocketConnection) => {
    const { setFigureSetIds, setWardrobe, setNftOutfits, setHotLooks, setAvatarEffectType } = avatarEditorStore.getState();

    return subscribeAll(subscribe, [
        on(FigureSetIdsEventMessage, (data) => {
            setFigureSetIds(data.figureSetIds, data.boundFurnitureNames);
        }),

        on(WardrobeMessage, (data) => {
            const maxSlots = Math.max(0, configInteger(WARDROBE_SLOTS_KEY, DEFAULT_WARDROBE_SLOTS));
            const wardrobe: AvatarEditorWardrobeOutfit[] = Array.from({ length: maxSlots }, () => null);

            for (const outfit of data.outfits) {
                const index = outfit.slotId - 1;

                if (index >= 0 && index < wardrobe.length) wardrobe[index] = { figure: outfit.figure, gender: normalizeGender(outfit.gender) };
            }

            setWardrobe(wardrobe);
        }),

        on(UserNftWardrobeMessage, data => setNftOutfits(data.nftAvatars)),

        on(AvatarEffectActivatedMessage, data => setAvatarEffectType(data.type)),

        on(AvatarEffectExpiredMessage, (data) => {
            if (avatarEditorStore.getState().avatarEffectType === data.type) setAvatarEffectType(-1);
        }),

        on(AvatarEffectMessage, (data) => {
            const { room, ownRoomIndex } = roomStore.getState();

            if (room && (data.objectId === ownRoomIndex)) setAvatarEffectType(data.effectId);
        }),

        on(AvatarEffectSelectedMessage, data => setAvatarEffectType(data.type)),

        on(HotLooksMessage, data => setHotLooks(data.hotLooks.map(look => ({ figure: look.figureString, gender: normalizeGender(look.gender) })))),

        // With an NFT outfit worn, the editor shows the fallback look on every tab but the NFT one.
        // An empty look is not loaded.
        on(UserNftWardrobeSelectionMessage, (data) => {
            const { setNftSelection, activeCategory, loadFigure } = avatarEditorStore.getState();

            setNftSelection(data.currentTokenId, data.fallbackFigureString, data.fallbackFigureGender);

            if ((activeCategory !== AvatarEditorCategory.Nfts) && (data.fallbackFigureString !== '')) loadFigure(data.fallbackFigureString, data.fallbackFigureGender);
        }),
    ]);
};
