/**
 * The menu the room's wired put over a user or a furni - build 140's `UnknownClass_706519` with its rows
 * (`UnknownClass_0efbc4`) on `wired_context_menu`, which `UnknownAvatarContextInfoButtonView_ef509d` and
 * `UnknownFurnitureContextInfoView_e81833` both show: the name of what was clicked over the options, as
 * wide as its texts need, scrolling past 360 high. An option whose conditions do not hold is grey and
 * cannot be chosen. Over a user it can end in a row back to the user's own menu. It has no minimize arrow
 * and does not fade.
 */
import type { IWiredContextMenuOption } from '@nitrodevco/nitro-packets';
import { useState } from 'react';

import { useTranslation } from '#base/context/system';
import { measureTemplateText, TemplateElement, TemplateItem, TemplateWindow } from '#base/theme';

import { arrangeWiredContextMenu } from './arrangeWiredContextMenu';

const BUTTON_COLOR = 0x2f414e;
const BUTTON_HOVER_COLOR = 0x48a4cd;
const LABEL_COLOR = 0xffffff;
const LABEL_DISABLED_COLOR = 0x8ba0b0;

/** A text's width on one line, however its window wraps it. */
const lineWidth = (element: TemplateElement, text: string): number => measureTemplateText(element, text, undefined)?.textWidth ?? 0;

export interface WiredContextMenuViewProps {
    title: string;
    options: readonly IWiredContextMenuOption[];
    onSelect: (optionId: number) => void;
    /** Opens the user's own menu in its place; without one there is no row for it. */
    onNormalMenu?: () => void;
}

export const WiredContextMenuView = ({ title, options, onSelect, onNormalMenu }: WiredContextMenuViewProps) => {
    const t = useTranslation();
    const [ hovered, setHovered ] = useState<string | undefined>(undefined);
    const rows = options.map(({ id, name, enabled }, index) => ({ key: `option_${index}`, name, enabled, onPress: () => onSelect(id) }));

    if (onNormalMenu) rows.push({ key: 'normal', name: t('wired.context_menu.normal', ''), enabled: true, onPress: onNormalMenu });

    const items = rows.map(({ key, name, enabled, onPress }): TemplateItem => ({
        key,
        from: 'item_template',
        bindings: {
            '': { visible: true },
            button: {
                color: (enabled && (hovered === key)) ? BUTTON_HOVER_COLOR : BUTTON_COLOR,
                disableSection: !enabled,
                onPointerTap: enabled ? onPress : undefined,
                onPointerOver: () => setHovered(key),
                onPointerOut: () => setHovered(current => ((current === key) ? undefined : current)),
            },
            label: { caption: name, color: enabled ? LABEL_COLOR : LABEL_DISABLED_COLOR },
        },
    }));

    return (
        <TemplateWindow
            id="habbo-room-ui-com/wired_context_menu"
            arrange={windows => arrangeWiredContextMenu(windows, title, rows.map(row => row.name), lineWidth)}
            bindings={{
                title: { caption: title },
                items: { items, scrollResetKey: options },
            }}
        />
    );
};
