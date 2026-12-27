/**
 * The inventory's bots page (`BotsView`): the `grid` and the preview of the selected bot, with
 * `place_button` for the room's owner.
 *
 * With nothing selected the first bot is. A press on a thumb selects it, and a press that leaves the
 * thumb drags the bot into the room.
 */
import { useEffect, useRef } from 'react';

import { checkBotInventoryInitialization, placeInventoryBotToRoom } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { UnseenItemCategory, useInventoryBotsActions, useInventoryStore, useInventoryUnseenIds } from '#base/context/inventory';
import { useIsRoomOwner } from '#base/context/room';
import { TemplateItem } from '#base/theme';

import { InventoryBotImage } from './InventoryBotImage';
import { InventoryPage, InventoryPageContext, inventoryPagePath, inventoryPageState, inventoryTemplateId, inventoryThumbLook, NO_INVENTORY_PAGE } from './inventoryPage';

/** The thumb's and the preview's directions. */
const THUMB_DIRECTION = 3;
const PREVIEW_DIRECTION = 4;

/** `inventory_thumb_xml`'s `bitmap` (40x40) and the page's `preview_image` (100x150): the picture is centred in them. */
const THUMB_SIZE = 40;
const PREVIEW_WIDTH = 100;
const PREVIEW_HEIGHT = 150;

const page = (name?: string) => inventoryPagePath('bots', name);

export const useInventoryBotsPage = ({ active, templates }: InventoryPageContext): InventoryPage => {
    const { send } = useWebSocketContext();
    const bots = useInventoryStore(x => x.bots);
    const listInitialized = useInventoryStore(x => x.botListInitialized);
    const selectedBotId = useInventoryStore(x => x.botSelectedId);
    const unseenBotIds = useInventoryUnseenIds(UnseenItemCategory.BOT);
    const isRoomOwner = useIsRoomOwner();
    const { selectBot } = useInventoryBotsActions();
    // The thumb held down, so leaving it is a drag.
    const heldBot = useRef(-1);

    const selectedBot = bots.find(bot => bot.id === selectedBotId);
    const firstBotId = bots[0]?.id;

    useEffect(() => {
        if (active) checkBotInventoryInitialization(send);
    }, [ active, send ]);

    useEffect(() => {
        if (active && !selectedBot && (firstBotId !== undefined)) selectBot(firstBotId);
    }, [ active, selectedBot, firstBotId, selectBot ]);

    if (!active) return NO_INVENTORY_PAGE;

    const showContent = listInitialized && (bots.length > 0);

    const thumbTemplate = templates[inventoryTemplateId('inventory_thumb_xml')];
    const thumbs: TemplateItem[] = thumbTemplate
        ? bots.map(bot => ({
                key: String(bot.id),
                from: thumbTemplate,
                bindings: {
                    '': {
                        onPointerDown: () => {
                            selectBot(bot.id);
                            heldBot.current = bot.id;
                        },
                        onPointerUp: () => {
                            heldBot.current = -1;
                        },
                        // Leaving the thumb while it is held drags the bot.
                        onPointerOut: () => {
                            if (heldBot.current !== bot.id) return;

                            heldBot.current = -1;
                            placeInventoryBotToRoom(bot.id);
                        },
                    },
                    ...inventoryThumbLook(bot.id === selectedBotId, unseenBotIds.includes(bot.id)),
                    bitmap: {
                        children: (
                            <InventoryBotImage
                                bot={bot}
                                headOnly
                                direction={THUMB_DIRECTION}
                                width={THUMB_SIZE}
                                height={THUMB_SIZE}
                            />
                        ),
                    },
                },
            }))
        : [];

    return {
        state: inventoryPageState(listInitialized, bots.length),
        bindings: {
            [page('grid')]: { visible: showContent, items: thumbs },
            [page('preview_container')]: { visible: showContent },
            [page('bot_name')]: { caption: selectedBot?.name ?? '' },
            [page('preview_image')]: {
                children: selectedBot && (
                    <InventoryBotImage
                        key={selectedBot.id}
                        bot={selectedBot}
                        headOnly={false}
                        direction={PREVIEW_DIRECTION}
                        width={PREVIEW_WIDTH}
                        height={PREVIEW_HEIGHT}
                    />
                ),
            },
            [page('bot_description')]: { caption: selectedBot?.motto ?? '' },
            [page('place_button')]: {
                disabled: !(selectedBot && isRoomOwner),
                onPointerTap: () => selectedBot && placeInventoryBotToRoom(selectedBot.id),
            },
        },
    };
};
