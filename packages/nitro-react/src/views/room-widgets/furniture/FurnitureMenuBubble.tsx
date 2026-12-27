/**
 * The furniture context menu bubble (`generic_usable_menu` or `guild_furni_menu`): a title over the
 * offered rows and the `minimize` region. The layout's other rows are hidden, and the bubble follows
 * the list's size.
 *
 * Not ported: the 100 ms delay of the guild title's tooltip, as a template binding has no delay.
 */
import { useState } from 'react';

import { TemplateBindings, TemplateWindow } from '#base/theme';

import { useButtonMenu, useMinimizedMenu } from '../object-menu/useButtonMenu';

/** One row of the menu's `buttons` list, by its name in the layout. */
export interface FurnitureMenuButton {
    key: string;
    label: string;
    onPointerTap: () => void;
}

export type FurnitureMenuLayout = 'generic_usable_menu' | 'guild_furni_menu';

export interface FurnitureMenuBubbleProps {
    menu: FurnitureMenuLayout;
    /** The title's caption (`furni_name`, or `name` on the guild menu), already translated. */
    title: string;
    /** `profile_link`'s tooltip on the guild menu. */
    titleTooltip?: string;
    /** `profile_link` on the guild menu opens the group; the generic menu's title is not clickable. */
    onTitleTap?: () => void;
    /** The rows offered, each with its label already translated; the layout's other rows are hidden. */
    buttons: FurnitureMenuButton[];
}

/** Each layout's rows, in its `buttons` list. */
const MENU_ROWS: Record<FurnitureMenuLayout, readonly string[]> = {
    generic_usable_menu: [ 'use' ],
    guild_furni_menu: [ 'join', 'home_room', 'open_forum' ],
};

/** Each layout's title text. */
const TITLE_TEXT: Record<FurnitureMenuLayout, string> = {
    generic_usable_menu: 'furni_name',
    guild_furni_menu: 'name',
};

const PROFILE_LINK_HOVER_COLOR = 0x91c2ff;
const PROFILE_LINK_COLOR = 0xffffff;

export const FurnitureMenuBubble = ({ menu, title, titleTooltip, onTitleTap, buttons }: FurnitureMenuBubbleProps) => {
    const { showButton } = useButtonMenu();
    const { minimizedView, bindings: minimizeBindings } = useMinimizedMenu();
    const [ titleHovered, setTitleHovered ] = useState(false);

    if (minimizedView) return minimizedView;

    const isGuild = (menu === 'guild_furni_menu');

    const bindings: TemplateBindings = {
        ...minimizeBindings,
        [TITLE_TEXT[menu]]: {
            caption: title,
            setCaptionAfterBuild: true,
            ...(isGuild && { color: titleHovered ? PROFILE_LINK_HOVER_COLOR : PROFILE_LINK_COLOR }),
        },
    };

    if (isGuild) {
        bindings.profile_link = {
            tooltip: titleTooltip,
            onPointerTap: onTitleTap,
            onPointerOver: () => setTitleHovered(true),
            onPointerOut: () => setTitleHovered(false),
        };
    }

    for (const row of MENU_ROWS[menu]) {
        const button = buttons.find(each => each.key === row);

        if (button) showButton(bindings, row, button.onPointerTap, { caption: button.label });
        else bindings[row] = { visible: false };
    }

    return (
        <TemplateWindow
            id={`habbo-room-ui-com/${menu}`}
            bindings={bindings}
        />
    );
};
