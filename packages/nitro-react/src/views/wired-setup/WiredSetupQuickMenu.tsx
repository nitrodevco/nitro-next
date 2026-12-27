/**
 * The frame's quick menu (`MenuPreset`), drawn from the style's `quick_menu` template, as wide as
 * its widest caption plus `menuRightOffset`.
 *
 * A click on a row runs it and closes the menu, except on the checkbox row, which flips the box and
 * keeps the menu open. A click anywhere else closes it.
 */
import { Container } from 'pixi.js';
import { Fragment, useRef, useState } from 'react';

import { Border, Box, CheckBox, Region, useOutsideClick } from '#base/theme';
import { WiredStyle } from '#base/wired';

import { useWiredCaption } from './kit/useWiredCaption';
import { WiredDisabled } from './kit/WiredDisabled';
import { WiredText } from './kit/WiredText';

/** A `SPACER` is `null`. */
export interface WiredSetupQuickMenuItem {
    /** A `${key}` caption, or a literal (`Erase from existence`). */
    name: string;
    onClick: () => void;
    tooltip?: string;
    /** The item's checkbox state, for the one item that has a checkbox. */
    checked?: boolean;
    disabled?: boolean;
}

export interface WiredSetupQuickMenuProps {
    style: WiredStyle;
    items: (WiredSetupQuickMenuItem | null)[];
    onClose: () => void;
}

const MenuRow = ({ style, item, onClose }: { style: WiredStyle; item: WiredSetupQuickMenuItem; onClose: () => void }) => {
    const { quickMenu } = style.templates;
    const caption = useWiredCaption();
    const [ hovered, setHovered ] = useState(false);
    const disabled = item.disabled ?? false;
    const hasCheckbox = item.checked !== undefined;

    const onTap = () => {
        if (disabled) return;

        item.onClick();

        if (!hasCheckbox) onClose();
    };

    return (
        <Region
            tooltip={item.tooltip && caption(item.tooltip)}
            backgroundColor={(hovered && !disabled) ? quickMenu.itemHoverColor : undefined}
            cursor={disabled ? undefined : 'pointer'}
            onPointerOver={() => setHovered(true)}
            onPointerOut={() => setHovered(false)}
            onPointerTap={onTap}
            layout={{ position: 'relative', height: quickMenu.itemHeight, paddingLeft: quickMenu.text.x, paddingTop: quickMenu.text.y, paddingRight: style.menuRightOffset, flexShrink: 0 }}
        >
            <WiredDisabled disabled={disabled}>
                {hasCheckbox && (
                    <CheckBox
                        variant={quickMenu.checkbox.variant}
                        selected={item.checked}
                        disabled={disabled}
                        layout={{ position: 'absolute', left: quickMenu.checkbox.x, top: quickMenu.checkbox.y, width: quickMenu.checkbox.width, height: quickMenu.checkbox.height }}
                    />
                )}
                <WiredText
                    text={item.name}
                    wrap={false}
                    color={quickMenu.text.color}
                />
            </WiredDisabled>
        </Region>
    );
};

export const WiredSetupQuickMenu = ({ style, items, onClose }: WiredSetupQuickMenuProps) => {
    const { quickMenu } = style.templates;
    const ref = useRef<Container>(null);

    useOutsideClick(ref, onClose);

    return (
        <Region
            ref={ref}
            backgroundColor="#000000"
            layout={{ flexDirection: 'column', padding: 1, alignSelf: 'flex-start' }}
        >
            <Border
                variant={quickMenu.outerBorderVariant}
                tintColor={quickMenu.outerBorderColor ?? undefined}
                layout={{ flexDirection: 'column', padding: 1 }}
            >
                <Border
                    variant={quickMenu.innerBorderVariant}
                    tintColor={quickMenu.innerBorderColor ?? undefined}
                    layout={{ flexDirection: 'column' }}
                >
                    {items.map((item, index) => (
                        <Fragment key={index}>
                            {item
                                ? (
                                        <MenuRow
                                            style={style}
                                            item={item}
                                            onClose={onClose}
                                        />
                                    )
                                : (
                                        <Box layout={{ height: quickMenu.spacerHeight, flexShrink: 0, paddingLeft: quickMenu.spacerLineInset, paddingRight: quickMenu.spacerLineInset, paddingTop: 1 }}>
                                            <Region
                                                backgroundColor={quickMenu.spacerLineColor}
                                                layout={{ height: 1, flexGrow: 1 }}
                                            />
                                        </Box>
                                    )}
                        </Fragment>
                    ))}
                </Border>
            </Border>
        </Region>
    );
};
