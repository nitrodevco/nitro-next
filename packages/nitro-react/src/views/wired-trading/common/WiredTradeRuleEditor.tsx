/**
 * One trade rule of a contract (`TradeRuleEditorPreset`): its title and its nodes as 42x42 cells,
 * followed by the "+" that adds one.
 *
 * - A node cell shows the furni's or the coins icon, the amount in a badge unless it is a single
 *   furni, and a close "x" while hovered (not in overview mode). A click edits the node, and a
 *   pressed cell sinks a pixel and darkens.
 * - A rule has up to `MAX_NODES_IN_RULE` nodes on one line; the "+" hides at that number. With
 *   `onRemove` a close "x" shows while the rule is hovered.
 * - Overview mode (the reward popup) has no "+" and no close buttons, the nodes wrap, and a click
 *   reports the node.
 *
 * Controlled: the caller keeps the nodes (see `WiredContractSlice`) and answers the callbacks.
 */
import type { ITradeRequirementNode } from '@nitrodevco/nitro-packets';
import { TradeRequirementNodeType } from '@nitrodevco/nitro-packets';
import { useState } from 'react';

import { WIRED_TRADE_RULE_MAX_NODES } from '#base/context/wired-trading';
import { useWiredChestItemIconUrl } from '#base/hooks';
import { Border, Box, LayoutImage, Region, ThemeImage, ThemeText } from '#base/theme';
import { useWiredCaption } from '#base/views/wired-setup/kit/useWiredCaption';
import { useWiredDisabled, wiredDisabledAlpha } from '#base/views/wired-setup/kit/useWiredDisabled';
import { useWiredFillLayout } from '#base/views/wired-setup/kit/useWiredFillLayout';

import { WiredTradingPlusButton } from './WiredTradingPlusButton';

const CELL_SIZE = 42;
const CELL_SPACING = 6;

/**
 * A small bordered grey "x". Only the rule's "x" carries an `etching_color` in the template
 * (`etched`); the node's has none.
 */
export const WiredTradeRuleCloseButton = ({ onPress, etched = false, tooltip, layout }: { onPress: () => void; etched?: boolean; tooltip?: string; layout: { left?: number; right?: number; top: number } }) => (
    <Region
        tooltip={tooltip}
        dynamicStyle="brightness_and_shadow_under"
        cursor="pointer"
        onPointerTap={(event) => {
            event.stopPropagation();
            onPress();
        }}
        layout={{ position: 'absolute', width: 15, height: 15, ...layout }}
    >
        <Border
            variant="12"
            tintColor="#dddddd"
            dynamicRole="bg"
            layout={{ width: 15, height: 15 }}
        >
            <ThemeImage
                src={LayoutImage('habbo-window-manager-com/common_close_x.png')}
                bitmap={{ stretchedX: false, stretchedY: false, ...(etched && { etchingColor: 0x48000000 }), fitSizeToContents: true }}
                tint="#777777"
                dynamicRole="bg"
                layout={{ position: 'absolute', left: 3, top: 3, width: 9, height: 9 }}
            />
        </Border>
    </Region>
);

interface NodeCellProps {
    node: ITradeRequirementNode;
    closable: boolean;
    onPress?: () => void;
    onClose?: () => void;
}

const NodeCell = ({ node, closable, onPress, onClose }: NodeCellProps) => {
    const [ hovered, setHovered ] = useState(false);
    const isFurni = (Number(node.type) === Number(TradeRequirementNodeType.Furni));
    const iconUrl = useWiredChestItemIconUrl(isFurni ? node.itemType : undefined);
    const showQuantity = (node.amount !== 1) || !isFurni;

    return (
        <Region
            dynamicStyle="brightness_and_shadow_under_gentle"
            cursor={onPress ? 'pointer' : undefined}
            onPointerTap={onPress}
            onPointerOver={() => setHovered(true)}
            onPointerOut={() => setHovered(false)}
            layout={{ position: 'relative', width: CELL_SIZE, height: CELL_SIZE, flexShrink: 0 }}
        >
            <Border
                variant="4"
                tintColor="#eeeeee"
                dynamicRole="icon"
                layout={{ position: 'absolute', left: 0, top: 0, width: CELL_SIZE, height: CELL_SIZE }}
            >
                {/* The 46x40 bitmap sits at -3,0 of the 40x40 widget at 1,1. */}
                {isFurni && (iconUrl !== '') && (
                    <ThemeImage
                        src={iconUrl}
                        bitmap={{ stretchedX: false, stretchedY: false, pivot: 'center' }}
                        layout={{ position: 'absolute', left: -2, top: 1, width: 46, height: 40 }}
                    />
                )}
                {!isFurni && (
                    <ThemeImage
                        src={LayoutImage('habbo-window-manager-com/inventory_furni_icon_credits.png')}
                        bitmap={{ stretchedX: false, stretchedY: false, fitSizeToContents: true }}
                        layout={{ position: 'absolute', left: 8, top: 12, width: 25, height: 18 }}
                    />
                )}
                {showQuantity && (
                    <Box
                        alpha={0.8}
                        layout={{ position: 'absolute', right: 3, top: 27, minWidth: 16, height: 13 }}
                    >
                        <Border
                            variant="4"
                            tintColor="#cccccc"
                            layout={{ minWidth: 16, height: 13, paddingLeft: 3, paddingRight: 3, alignItems: 'center' }}
                        >
                            <ThemeText
                                text={String(node.amount)}
                                textStyle="u_bold"
                                textOptions={{ fontSize: 10, fill: '#222222' }}
                                verticalAlign="top"
                                layout={{ marginTop: -1 }}
                            />
                        </Border>
                    </Box>
                )}
                {closable && hovered && onClose && (
                    <WiredTradeRuleCloseButton
                        onPress={onClose}
                        layout={{ left: 27, top: 0 }}
                    />
                )}
            </Border>
        </Region>
    );
};

export interface WiredTradeRuleEditorProps {
    /** A literal or `${key}`. */
    title: string;
    nodes: ITradeRequirementNode[];
    /** Read only: the nodes wrap, a click reports the node through `onEditNode`. */
    overview?: boolean;
    /** The "+". */
    onAddNode?: () => void;
    /** A node was clicked, by index. */
    onEditNode?: (index: number) => void;
    /** A node's close "x", by index. */
    onRemoveNode?: (index: number) => void;
    /** The rule's close "x"; without it the rule cannot be removed. */
    onRemove?: () => void;
}

export const WiredTradeRuleEditor = ({ title, nodes, overview = false, onAddNode, onEditNode, onRemoveNode, onRemove }: WiredTradeRuleEditorProps) => {
    const caption = useWiredCaption();
    const disabled = useWiredDisabled();
    const fillLayout = useWiredFillLayout();
    const [ hovered, setHovered ] = useState(false);
    const canAdd = !overview && !disabled && (nodes.length < WIRED_TRADE_RULE_MAX_NODES);

    return (
        <Region
            alpha={wiredDisabledAlpha(disabled)}
            disabled={disabled}
            onPointerOver={() => setHovered(true)}
            onPointerOut={() => setHovered(false)}
            layout={{ position: 'relative', flexDirection: 'column', flexShrink: 0, ...fillLayout }}
        >
            <Border
                variant="5"
                tintColor="#dadada"
                layout={{ alignSelf: 'stretch', flexDirection: 'column', paddingLeft: 6, paddingRight: 6, paddingTop: 3, paddingBottom: 5, minHeight: 68 }}
            >
                <ThemeText
                    text={caption(title)}
                    textStyle="u_regular"
                    verticalAlign="top"
                    layout={{ height: 18 }}
                />
                <Box layout={{ flexDirection: 'row', flexWrap: overview ? 'wrap' : 'nowrap', gap: CELL_SPACING, minHeight: CELL_SIZE }}>
                    {nodes.map((node, index) => (
                        <NodeCell
                            key={index}
                            node={node}
                            closable={!overview}
                            onPress={onEditNode ? () => onEditNode(index) : undefined}
                            onClose={onRemoveNode ? () => onRemoveNode(index) : undefined}
                        />
                    ))}
                    {!overview && (nodes.length < WIRED_TRADE_RULE_MAX_NODES) && (
                        <Box layout={{ width: 26, height: CELL_SIZE, paddingLeft: 2, paddingTop: 10, flexShrink: 0 }}>
                            <WiredTradingPlusButton
                                disabled={!canAdd}
                                onPress={() => onAddNode?.()}
                            />
                        </Box>
                    )}
                </Box>
            </Border>
            {!overview && hovered && onRemove && (
                <WiredTradeRuleCloseButton
                    onPress={onRemove}
                    etched
                    layout={{ right: 4, top: 3 }}
                />
            )}
        </Region>
    );
};
