import { AvatarGenderType, ISimpleRoomObjectData } from '@nitrodevco/nitro-api';
import { FederatedPointerEvent } from 'pixi.js';
import { useState } from 'react';

import { useBadgeImageUrl, useTranslation } from '#base/context/system';
import { getGlobalRect, GlobalRect, TemplateBindings, TemplateWindow, TemplateWindows, useAvatarImageTexture } from '#base/theme';
import { isHandItem } from '#base/utils';
import { BadgeDetailsPopup } from '#base/views/shared/BadgeDetailsPopup';
import { useBadgeDetails } from '#base/views/shared/useBadgeDetails';

import { arrangeInfostandButtons } from './infostandButtons';

/**
 * The bot panel: `bot_view` for an ordinary bot (`InfoStandBotView`), `rentable_bot_view` for a
 * rentable one (`InfoStandRentableBotView`), with move, rotate and pick up buttons under it.
 *
 * The templates do not draw `avatar_image`: the cropped figure, facing southwest, is put in it, and
 * the widget is sized to the bitmap, which centres it. Hovering the bot badge shows its details; the
 * rentable bot's badge has no hover. `motto_text` is drawn read-only.
 */
export interface InfostandBotViewProps {
    objectData: ISimpleRoomObjectData;
    /** A rentable bot gets `rentable_bot_view`, any other bot `bot_view`. */
    rentable: boolean;
    name: string;
    /** A rentable bot's blurb; an ordinary bot has none. */
    motto: string;
    figure: string;
    gender: AvatarGenderType;
    /** Who put it here - only a rentable bot names an owner. */
    ownerName: string;
    /** What it is holding, if anything. */
    carryItem: number;
    /** Move and rotate for anyone with rights, pick up for its owner. */
    canMove?: boolean;
    canPickUp?: boolean;
    onMove?: () => void;
    onRotate?: () => void;
    onPickUp?: () => void;
    onClose: () => void;
}

/** Every bot's one badge. */
const BOT_BADGE = 'BOT';

/** The motto field is `textHeight + 5` high, no lower than this, and its container 3 taller. */
const MIN_MOTTO_HEIGHT = 23;
const MAX_MOTTO_HEIGHT = 50;
const MOTTO_TEXT_OFFSET = 3;

/** The hand item text is this much taller than its text. */
const TEXT_PADDING = 5;

/** The border is this much taller than the element list. */
const BORDER_PADDING = 20;

/** In the layout's order; each region holds the button of the same name. */
const BUTTON_REGIONS = [ 'whisper', 'ignore', 'unignore', 'move', 'rotate', 'pick' ] as const;

export const InfostandBotView = ({ rentable, name, motto, figure, gender, ownerName, carryItem, canMove = false, canPickUp = false, onMove, onRotate, onPickUp, onClose }: InfostandBotViewProps) => {
    const t = useTranslation();
    const badgeUrl = useBadgeImageUrl();
    const avatar = useAvatarImageTexture(figure, gender, { cropped: true, direction: 4 });
    const badgeDetails = useBadgeDetails();
    const [ badgeAnchor, setBadgeAnchor ] = useState<GlobalRect | null>(null);

    const carriesItem = isHandItem(carryItem);
    const handItemText = carriesItem ? t('infostand.text.handitem', '', { item: t(`handitem${carryItem}`, `handitem${carryItem}`) }) : '';
    const botBadge = badgeUrl(BOT_BADGE);

    const avatarImage = avatar.texture && (
        <pixiSprite
            texture={avatar.texture}
            eventMode="none"
            layout={{ position: 'absolute', left: 0, top: 0, width: avatar.width, height: avatar.height }}
        />
    );

    /** Sizes the widget to its bitmap, which re-centres it. */
    const fitAvatar = ({ find }: TemplateWindows) => {
        const widget = find('avatar_image');

        if (!widget || !avatar.texture) return;

        widget.setWidth(avatar.width);
        widget.setHeight(avatar.height);
    };

    const fitBorder = ({ find }: TemplateWindows) => {
        const border = find('info_border');
        const list = find('info_border/infostand_element_list');

        if (!border || !list) return undefined;

        list.setHeight(list.scrollableRegion.height);
        border.setHeight(list.height + BORDER_PADDING);

        return border;
    };

    const fitHandItem = ({ find }: TemplateWindows, key: string) => {
        const text = find(key);

        if (text) text.setHeight(text.textHeight + TEXT_PADDING);
    };

    if (!rentable) {
        const bindings: TemplateBindings = {
            '#close': { onPointerTap: onClose },
            name_text: { caption: name, visible: true },
            avatar_image: { children: avatarImage },
            badge_0: {
                asset: botBadge,
                onPointerOver: (event: FederatedPointerEvent) => setBadgeAnchor(getGlobalRect(event.currentTarget)),
                onPointerOut: () => setBadgeAnchor(null),
            },
            motto_text: { caption: motto, disabled: true },
            handitem_spacer: { visible: carriesItem },
            handitem_txt: { visible: carriesItem, caption: handItemText },
        };

        const arrange = (windows: TemplateWindows) => {
            const { find, root } = windows;

            fitAvatar(windows);

            const mottoText = find('motto_container/motto_text');

            if (mottoText) {
                mottoText.setHeight(Math.max(Math.min(mottoText.textHeight + TEXT_PADDING, MAX_MOTTO_HEIGHT), MIN_MOTTO_HEIGHT));
                find('motto_container')?.setHeight(mottoText.height + MOTTO_TEXT_OFFSET);
            }

            fitHandItem(windows, 'handitem_txt');

            const border = fitBorder(windows);
            const window = root();

            if (!border || !window) return;

            window.setWidth(border.width);
            window.setHeight(window.scrollableRegion.height);
        };

        return (
            <>
                <TemplateWindow
                    id="habbo-room-ui-com/bot_view"
                    bindings={bindings}
                    arrange={arrange}
                    context={{ type: 'bot', name, figure, gender }}
                />
                {badgeAnchor && (
                    <BadgeDetailsPopup
                        templateId="habbo-room-ui-com/badge_details"
                        anchor={badgeAnchor}
                        side="left"
                        details={badgeDetails(BOT_BADGE)}
                    />
                )}
            </>
        );
    }

    // Whisper and ignore never show for a bot.
    const shown: Record<typeof BUTTON_REGIONS[number], boolean> = { whisper: false, ignore: false, unignore: false, move: canMove, rotate: canMove, pick: canPickUp };
    const presses: Partial<Record<typeof BUTTON_REGIONS[number], (() => void) | undefined>> = { move: onMove, rotate: onRotate, pick: onPickUp };

    const bindings: TemplateBindings = {
        '#close': { onPointerTap: onClose },
        name_text: { caption: name, visible: true },
        description_text: { caption: motto, visible: true },
        owner_text: ownerName.length ? { caption: t('infostand.text.botowner', '', { name: ownerName }), visible: true } : { caption: '', visible: false },
        handitem_spacer: { visible: carriesItem },
        handitem_text: { visible: carriesItem, caption: handItemText },
        avatar_image: { children: avatarImage },
        badge: { asset: botBadge },
    };

    for (const key of BUTTON_REGIONS) {
        bindings[`button_list/${key}`] = { visible: shown[key] };

        const press = presses[key];

        if (press) bindings[`button_list/${key}/${key}`] = { onPointerTap: () => press() };
    }

    const arrange = (windows: TemplateWindows) => {
        const { find, root } = windows;

        fitAvatar(windows);
        fitHandItem(windows, 'handitem_text');

        const buttons = find('button_list');

        if (buttons) {
            // The shown regions are arranged last first.
            arrangeInfostandButtons(buttons, find, [ ...BUTTON_REGIONS ].reverse(), key => `button_list/${key}/${key}`);
        }

        // The window is as wide as the wider of the border and the buttons, the narrower one pushed
        // to its right edge.
        const border = fitBorder(windows);
        const window = root();

        if (!border || !window || !buttons) return;

        window.setWidth(Math.max(border.width, buttons.width));
        window.setHeight(window.scrollableRegion.height);

        if (border.width < buttons.width) {
            border.setX(window.width - border.width);
            buttons.setX(0);
        } else {
            buttons.setX(window.width - buttons.width);
            border.setX(0);
        }
    };

    return (
        <TemplateWindow
            id="habbo-room-ui-com/rentable_bot_view"
            bindings={bindings}
            arrange={arrange}
            context={{ type: 'rentable_bot', name, figure, gender, ownerName }}
        />
    );
};
