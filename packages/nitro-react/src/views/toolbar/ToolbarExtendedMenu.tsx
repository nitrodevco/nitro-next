/**
 * The me menu and progression menu over the bottom bar (`AbstractSubMenuController`, templates
 * `me_menu_new_view` and `prog_menu_view`): a row of regions, each coloured under the pointer. A
 * click hides the menu and runs the region's item. It covers the chat input where they meet.
 *
 * The regions the code adds (one per reward track) are clones of a layout's region, put before the
 * list's last window, the spacer.
 */
import { useState } from 'react';

import { Box, findTemplateChild, TemplateBinding, TemplateBindings, TemplateElement, TemplateItem, TemplateWindow, useTemplate } from '#base/theme';
import { UnseenItemCounterView } from '#base/views/shared/UnseenItemCounterView';

/** The bottom bar's height: the menu's bottom sits on its top. */
const BAR_HEIGHT = 46;

const TEXT_COLOR_HOVER = 0x21cff4;
const TEXT_COLOR = 0xffffff;

/** Over every frame (from 100), under the floating popups (90000) and the modal layer (95000). */
const SUB_MENU_Z_INDEX = 80000;

/** The unseen counter's inset from its region's right and top. */
const COUNTER_INSET = 5;

/** The list by name, or by an `@N/@N` path from the root for an unnamed one (the me menu's). */
const findList = (elements: readonly TemplateElement[], listName: string): TemplateElement | undefined => {
    if (!listName.startsWith('@')) return findTemplateChild(elements, listName);

    return listName.split('/').reduce<TemplateElement | undefined>((element, part) => element?.children[Number(part.slice(1))], elements[0]);
};

export interface ToolbarExtendedMenuItem {
    /** The region's name in the layout. */
    name: string;
    /** Every region the layout has is listed; the ones the menu's code hides are `false`. */
    visible: boolean;
    action?: () => void;
    unseenCount?: number;
    /**
     * A clone the code adds: the layout's region it is cloned from, whose `<from>_icon_*` bitmaps it
     * keeps.
     */
    from?: string;
    /** The clone's `field_text`. */
    caption?: string;
}

interface ToolbarExtendedMenuProps {
    templateId: string;
    items: ToolbarExtendedMenuItem[];
    /** The list the clones are added to (`menu_items`, or `@N/@N` for an unnamed one). */
    listName?: string;
    /** The window's height, where its code sets it. */
    height?: number;
    onClose: () => void;
}

export const ToolbarExtendedMenu = ({ templateId, items, listName, height, onClose }: ToolbarExtendedMenuProps) => {
    const [ hovered, setHovered ] = useState<string | undefined>(undefined);
    const template = useTemplate(templateId);
    const clones = items.filter(item => item.from !== undefined);
    const list = (listName !== undefined) && template ? findList(template.elements, listName) : undefined;

    /** A region's bindings, found in the region itself (`''`): its own, or a clone's. */
    const regionBindings = ({ name, visible, action, unseenCount, from = name, caption }: ToolbarExtendedMenuItem): TemplateBindings => {
        const over = (hovered === name);
        const region: TemplateBinding = {
            visible,
            onPointerOver: () => setHovered(name),
            onPointerOut: () => setHovered(current => ((current === name) ? undefined : current)),
            onPointerTap: () => {
                onClose();
                action?.();
            },
            children: unseenCount
                ? (
                        <UnseenItemCounterView
                            count={unseenCount}
                            layout={{ position: 'absolute', right: COUNTER_INSET, top: COUNTER_INSET }}
                        />
                    )
                : undefined,
        };

        return {
            '': region,
            [`${from}_icon_color`]: { visible: over },
            [`${from}_icon_grey`]: { visible: !over },
            field_text: { color: over ? TEXT_COLOR_HOVER : TEXT_COLOR, ...(caption !== undefined && { caption }) },
        };
    };
    const bindings: TemplateBindings = {};

    if (list && clones.length) {
        // The code's clones go before the list's last window.
        const own = items.filter(item => item.from === undefined);
        const item = (element: TemplateElement, index: number): TemplateItem => {
            const region = own.find(item => item.name === element.name);

            return { key: element.name ?? `@${index}`, from: element, bindings: region && regionBindings(region) };
        };
        const children = list.children.map(item);

        bindings[listName as string] = {
            items: [
                ...children.slice(0, -1),
                ...clones.map(clone => ({ key: clone.name, from: clone.from as string, bindings: regionBindings(clone) })),
                ...children.slice(-1),
            ],
        };
    } else {
        for (const item of items) {
            if (item.from !== undefined) continue;

            for (const [ key, binding ] of Object.entries(regionBindings(item))) bindings[key ? `${item.name}/${key}` : item.name] = binding;
        }
    }

    return (
        <Box
            zIndex={SUB_MENU_Z_INDEX}
            layout={{ position: 'absolute', left: 3, bottom: BAR_HEIGHT }}
        >
            <TemplateWindow
                id={templateId}
                bindings={bindings}
                // Sets the height alone; the window keeps the width its items give it.
                arrange={(height !== undefined) ? ({ root }) => root()?.setHeight(height) : undefined}
            />
        </Box>
    );
};
