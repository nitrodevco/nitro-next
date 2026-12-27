/**
 * Binding clothing furni (`FurnitureContextMenuWidgetHandler`): the redeem remembers the figure the
 * dialog showed, and puts it on once the server's `FigureSetIdsMessage` lists the furni among the
 * bound ones, within 5 s of the redeem. Any other `FigureSetIdsMessage` is only the avatar editor's.
 */
import { AvatarGenderType } from '@nitrodevco/nitro-api';
import { CustomizeAvatarWithFurniComposer, UpdateFigureDataComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';

const PENDING_TIMEOUT_MS = 5000;

type PendingRedeem = {
    furniName: string;
    figure: string;
    gender: AvatarGenderType;
    sentAt: number;
};

let pending: PendingRedeem | null = null;

export const redeemPurchasableClothing = (send: Send, objectId: number, furniName: string, figure: string, gender: AvatarGenderType) => {
    pending = { furniName, figure, gender, sentAt: Date.now() };

    send(new CustomizeAvatarWithFurniComposer({ itemId: objectId }));
};

/**
 * A stale request is dropped; a fresh one waits until the bound names include its furni, then the
 * figure goes on.
 */
export const onPurchasableClothingFigureSetIds = (send: Send, boundFurnitureNames: string[]) => {
    if (!pending) return;

    if ((Date.now() - pending.sentAt) > PENDING_TIMEOUT_MS) {
        pending = null;

        return;
    }

    if (boundFurnitureNames.indexOf(pending.furniName) === -1) return;

    send(new UpdateFigureDataComposer({ figure: pending.figure, gender: pending.gender }));

    pending = null;
};
