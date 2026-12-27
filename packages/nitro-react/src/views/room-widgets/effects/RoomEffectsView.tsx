/**
 * The effects the user owns (`EffectsWidget`, `effects_widget` layout), its bottom left corner 2
 * right of the toolbar at the toolbar's bottom.
 *
 * `time_left` and `loader_bar` count down once a second from when the server last said how long was
 * left, stop at zero and wait for the server's expiry. A permanent effect shows no time left. A row
 * is rebuilt whenever its effect changes, so a hover's hilite is kept only for the state it began
 * in.
 *
 * The icons are in `habbo-inventory-com`, which is not in the boot preload, so the first one drawn
 * pulls its bundle in.
 */
import { useState } from 'react';

import { useTranslation } from '#base/context/system';
import { UserAvatarEffect } from '#base/context/user';
import { EFFECT_SECONDS_PER_DAY, formatEffectTimeLeft, secondsLeftOf } from '#base/context/user/store/avatarEffectsModel';
import { useClock } from '#base/hooks';
import { Box, LayoutImage, LayoutWindow, TemplateItem, TemplateWindow, TemplateWindows, useTemplate } from '#base/theme';
import { avatarEffectIcon } from '#base/views/shared/avatarEffectIcon';

export interface RoomEffectsViewProps {
    effects: UserAvatarEffect[];
    /** Switching on an effect that is not running yet; it starts counting down. */
    onActivate: (type: number) => void;
    /** Wearing one that is already running, or taking it off again. */
    onToggleWear: (type: number, isInUse: boolean) => void;
    onClose: () => void;
    /** The toolbar's width plus the 2 it stands off. */
    left: number;
}

const WIDGET_TEMPLATE = 'habbo-room-ui-com/effects_widget';
const SELECTED_TEMPLATE = 'habbo-room-ui-com/memenu_effect_selected';
const UNSELECTED_TEMPLATE = 'habbo-room-ui-com/memenu_effect_unselected';
const INACTIVE_TEMPLATE = 'habbo-room-ui-com/memenu_effect_inactive';

/** The hilite's art over the worn effect and over one only running. */
const FX_PAUSE = LayoutImage('habbo-room-ui-com/memenu_fx_pause.png');
const FX_PLAY = LayoutImage('habbo-room-ui-com/memenu_fx_play.png');

const LIST_HEIGHT_MAX = 320;
const LIST_HEIGHT_MIN = 48;

/**
 * The template's scrollable window does not hand on `scrollableRegion`, so it is read from its inner
 * list.
 */
const arrange = ({ find }: TemplateWindows) => {
    const list = find('list');

    if (!list) return;

    const inner = ('list' in list) ? (list.list as LayoutWindow | undefined) : undefined;
    const content = (inner ?? list).scrollableRegion.height;

    list.setHeight(Math.max(Math.min(content, LIST_HEIGHT_MAX), LIST_HEIGHT_MIN));
};

export const RoomEffectsView = ({ effects, onActivate, onToggleWear, onClose, left }: RoomEffectsViewProps) => {
    const t = useTranslation();
    const selectedTemplate = useTemplate(SELECTED_TEMPLATE);
    const unselectedTemplate = useTemplate(UNSELECTED_TEMPLATE);
    const inactiveTemplate = useTemplate(INACTIVE_TEMPLATE);
    /** The row the pointer is over, with the state `EffectView.update` last built it in. */
    const [ hovered, setHovered ] = useState<{ type: number; isInUse: boolean; isActive: boolean } | null>(null);
    const anyCounting = effects.some(effect => effect.isActive && !effect.isPermanent);
    // One tick a second, only while something is counting down.
    const now = useClock('epoch', 1000, anyCounting);

    if (!selectedTemplate || !unselectedTemplate || !inactiveTemplate) return null;

    const timeLeftText = (effect: UserAvatarEffect) => {
        const secondsLeft = secondsLeftOf(effect, now);

        if (secondsLeft > EFFECT_SECONDS_PER_DAY) return t('widgets.memenu.effects.active.daysleft', '', { days_left: String(Math.floor(secondsLeft / EFFECT_SECONDS_PER_DAY)) });

        return t('widgets.memenu.effects.active.timeleft', '', { time_left: formatEffectTimeLeft(secondsLeft) });
    };

    const items: TemplateItem[] = effects.map((effect) => {
        const common = {
            effect_name: { caption: `\${fx_${effect.type}}` },
            effect_icon: { asset: avatarEffectIcon(effect.type) },
            effect_amount: { caption: String(effect.amountInInventory) },
            effect_amount_bg1: { visible: effect.amountInInventory >= 2 },
        };

        if (!effect.isInUse && !effect.isActive) {
            return {
                key: `${effect.type}`,
                from: inactiveTemplate,
                bindings: { ...common, activate_effect: { onPointerTap: () => onActivate(effect.type) } },
            };
        }

        const state = { type: effect.type, isInUse: effect.isInUse, isActive: effect.isActive };
        const hiliteVisible = !!hovered && (hovered.type === effect.type) && (hovered.isInUse === effect.isInUse) && (hovered.isActive === effect.isActive);
        const share = (effect.isActive && (effect.duration > 0)) ? (secondsLeftOf(effect, now) / effect.duration) : 0;

        return {
            key: `${effect.type}`,
            from: effect.isInUse ? selectedTemplate : unselectedTemplate,
            bindings: {
                ...common,
                '': {
                    onPointerTap: () => onToggleWear(effect.type, effect.isInUse),
                    onPointerOver: effect.isActive ? () => setHovered(state) : undefined,
                    onPointerOut: effect.isActive ? () => setHovered(current => ((current?.type === effect.type) ? null : current)) : undefined,
                },
                effect_hilite: { asset: effect.isInUse ? FX_PAUSE : FX_PLAY, visible: hiliteVisible },
                time_left: effect.isPermanent ? { visible: false } : { caption: timeLeftText(effect) },
            },
            arrange: ({ find }) => {
                const bar = find('loader_bar');

                if (bar) bar.setWidth(share * bar.width);
            },
        };
    });

    return (
        <Box layout={{ position: 'absolute', left, bottom: 0 }}>
            <TemplateWindow
                id={WIDGET_TEMPLATE}
                bindings={{
                    close: { onPointerTap: onClose },
                    list: { items },
                    no_effects: { visible: !effects.length },
                }}
                arrange={arrange}
            />
        </Box>
    );
};
