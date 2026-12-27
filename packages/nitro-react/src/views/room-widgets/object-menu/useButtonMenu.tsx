/**
 * What every room object menu does to its template (`ButtonMenuView`, `ContextInfoView`): the rows
 * of the `buttons` list, their hover colour, and minimizing to `minimized_menu`.
 */
import { use, useLayoutEffect, useState } from 'react';

import { RoomObjectBubbleContext } from '#base/hooks';
import { TemplateBinding, TemplateBindings, TemplateWindow, useLatest } from '#base/theme';

const BUTTON_COLOR = 0x2d2a27;
const BUTTON_HOVER_COLOR = 0x48a4cd;

/** The label colours: an enabled row's, and a disabled row's or a VIP advert's. */
const LABEL_COLOR = 0xffffff;
const LABEL_DISABLED_COLOR = 0x585553;

const ICON_COLOR = 0xd4d0cd;
const ICON_DISABLED_COLOR = 0x585553;

/** The minimize icon is blue under the pointer, white otherwise. */
const MINIMIZE_COLOR = 0xffffff;
const MINIMIZE_HOVER_COLOR = 0x48a4cd;

export interface ShowButtonOptions {
    /** Over the row's `${key}` caption, for a parameter the layout's text has none of. */
    caption?: string;
    /** Whether the button is enabled. */
    enabled?: boolean;
    /** A VIP feature offered to a user without VIP: pressable, its label grey. */
    vipAdvert?: boolean;
    /** Shows the row's ducket icon. */
    ducket?: boolean;
    /** The row's button holds an `icon` - its `arrow_left` or `arrow_right`. */
    hasIcon?: boolean;
    tooltip?: string;
}

/**
 * Binds a menu's rows. A row's `icon` shows only for a VIP advert or a ducket row, so a sub-page's
 * arrow, which no menu passes either for, is hidden. `icon_vip` is left as the layout has it, and no
 * layout has an `icon_ducket`.
 *
 * Pass `recolorsOnHover` false for a menu whose rows do not turn blue under the pointer
 * (`AvatarMenuView`). A disabled row never turns blue.
 */
export const useButtonMenu = (recolorsOnHover = true) => {
    const [ hovered, setHovered ] = useState<string | undefined>(undefined);

    /** A `button`'s binding, by its path in the template: its press, and its colour under the pointer. */
    const button = (path: string, onPress: () => void, enabled = true, tooltip?: string): TemplateBinding => ({
        disabled: !enabled,
        tooltip,
        onPointerTap: enabled ? onPress : undefined,
        ...(recolorsOnHover && {
            color: (enabled && (hovered === path)) ? BUTTON_HOVER_COLOR : BUTTON_COLOR,
            onPointerOver: () => setHovered(path),
            onPointerOut: () => setHovered(current => ((current === path) ? undefined : current)),
        }),
    });

    /** Binds a shown row, with what its press does. */
    const showButton = (bindings: TemplateBindings, key: string, onPress: () => void, options: ShowButtonOptions = {}) => {
        const { caption, enabled = true, vipAdvert = false, ducket = false, hasIcon = false, tooltip } = options;
        const active = enabled || vipAdvert;

        bindings[`${key}/button`] = button(`${key}/button`, onPress, active, tooltip);
        bindings[`${key}/button/label`] = { caption, color: (active && !vipAdvert) ? LABEL_COLOR : LABEL_DISABLED_COLOR };

        if (hasIcon) bindings[`${key}/button/icon`] = { visible: vipAdvert || ducket, color: active ? ICON_COLOR : ICON_DISABLED_COLOR };
    };

    return { button, showButton };
};

/**
 * `onMinimize` collapses the menu to `minimized_menu`, whose own `minimize` brings it back.
 * `bindings` go on the menu's template; while `minimized`, `minimizedView` is drawn in its place.
 * Either way the menu is placed by its object again, though the pointer that pressed it holds it.
 */
export const useMinimizedMenu = () => {
    const [ minimized, setMinimized ] = useState(false);
    const [ hovered, setHovered ] = useState(false);
    const bubbleRef = useLatest(use(RoomObjectBubbleContext));

    const toggle = () => {
        setMinimized(!minimized);
        setHovered(false);
    };

    // Runs once the other view is in the tree, so the layout pass that sizes it places it. On mount
    // too: a menu set up in a bubble already up is placed by its object, not held by the hover.
    useLayoutEffect(() => bubbleRef.current?.forcePlacement(), [ minimized, bubbleRef ]);

    const bindings: TemplateBindings = {
        minimize: { onPointerTap: toggle, onPointerOver: () => setHovered(true), onPointerOut: () => setHovered(false) },
        'minimize/icon': { color: hovered ? MINIMIZE_HOVER_COLOR : MINIMIZE_COLOR },
    };

    const minimizedView = minimized
        ? (
                <TemplateWindow
                    id="habbo-room-ui-com/minimized_menu"
                    bindings={bindings}
                />
            )
        : null;

    return { minimized, minimizedView, bindings };
};
