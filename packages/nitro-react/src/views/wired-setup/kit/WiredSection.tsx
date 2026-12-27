/**
 * The block every wired dialog is built from (`SectionPreset`): the style's splitter across the full
 * width, then, inset by `sectionLeftRightMargin` on both sides, a header row and the content,
 * `sectionSpacing` apart.
 *
 * The header has the title (bold) and `headerOptionLeft` on the left; on the right, in this order,
 * `headerOptions`, the source type selector and the collapse button. Without a left option the title
 * wraps across what the right side leaves; with one it is a single line and the option takes the
 * rest (or its static width). The header is as high as its taller side; the right side is top
 * aligned.
 *
 * The folded state is the section's own, as in Flash; it starts from `defaultCollapsed` each time
 * the section mounts.
 *
 * A section standing directly in the frame's list is one of its elements (`WiredFrameListItem`): the
 * frame follows it with a spacer, and `InnerBorderFramePreset` hides the first one's splitter. A
 * hidden section keeps its place in that list, but not its spacer.
 */
import { ReactNode, useState } from 'react';

import { Box } from '#base/theme';

import { useWiredFillLayout } from './useWiredFillLayout';
import { WiredCollapseExpandButton } from './WiredCollapseExpandButton';
import { WiredDisabled } from './WiredDisabled';
import { WiredFlow } from './WiredFlow';
import { WiredFrameListItem } from './WiredFrameListItem';
import { WiredPaddedContainer } from './WiredPaddedContainer';
import { WiredSourceTypeSelector } from './WiredSourceTypeSelector';
import { WiredSplitter } from './WiredSplitter';
import { useWiredStyle } from './WiredStyleContext';
import { WiredText } from './WiredText';

/** See `WiredSourceTypeSelector`. */
export interface WiredSectionSourceTypeSelector {
    options: readonly number[];
    selected: number;
    onSelect: (sourceType: number) => void;
}

export interface WiredSectionProps {
    /** A literal or `${localization.key}`. */
    title: string;
    children?: ReactNode;
    /** Shows the collapse / expand button. */
    collapsible?: boolean;
    /** With `collapsible`: starts folded. */
    defaultCollapsed?: boolean;
    /** Disables the whole section. */
    disabled?: boolean;
    sourceTypeSelector?: WiredSectionSourceTypeSelector;
    /** Kit components placed at the header's right, before the selector. */
    headerOptions?: ReactNode;
    /** A kit component right after the title (the slider section's number input). */
    headerOptionLeft?: ReactNode;
    /** Lowers the title; only positive values apply. */
    titleYOffset?: number;
    /**
     * The content inset by `paddedSectionLeft` / `paddedSectionTop` inside the style's `border`
     * (`BorderSection`).
     */
    bordered?: boolean;
    /** Default `true`. */
    splitterVisible?: boolean;
    /** A CSS colour; the style's text colour when absent. */
    titleColor?: string | null;
    /** Whether the title's row is there. Default `true`. */
    headerVisible?: boolean;
    /** Default `true`. */
    visible?: boolean;
    /**
     * For a section drawn by a preset that is not a section itself (the Variable FX presets):
     * `InnerBorderFramePreset` only hides a section's splitter, so the first element keeps it.
     */
    keepsFirstSplitter?: boolean;
}

export const WiredSection = ({ visible = true, splitterVisible = true, keepsFirstSplitter = false, ...props }: WiredSectionProps) => (
    <WiredFrameListItem visible={visible}>
        {splitterHidden => (
            <WiredSectionBody
                {...props}
                splitterVisible={splitterVisible && (keepsFirstSplitter || !splitterHidden)}
            />
        )}
    </WiredFrameListItem>
);

const WiredSectionBody = ({ title, children, collapsible = false, defaultCollapsed = false, disabled = false, sourceTypeSelector, headerOptions, headerOptionLeft, titleYOffset = 0, bordered = false, splitterVisible = true, titleColor, headerVisible = true }: Omit<WiredSectionProps, 'visible' | 'keepsFirstSplitter'>) => {
    const style = useWiredStyle();
    const fillLayout = useWiredFillLayout();
    const [ expanded, setExpanded ] = useState(!(collapsible && defaultCollapsed));
    const hasLeftOption = (headerOptionLeft !== undefined) && (headerOptionLeft !== null) && (headerOptionLeft !== false);
    const hasMiscOptions = (headerOptions !== undefined) && (headerOptions !== null) && (headerOptions !== false);
    const hasRightOptions = hasMiscOptions || !!sourceTypeSelector || collapsible;
    const gap = style.genericHorizontalSpacing;
    const showsContent = !collapsible || expanded;

    const content = bordered
        ? (
                <WiredPaddedContainer
                    left={style.paddedSectionLeft}
                    top={style.paddedSectionTop}
                    right={style.paddedSectionLeft}
                    bottom={style.paddedSectionTop}
                    bordered
                    plainBorder
                >
                    {children}
                </WiredPaddedContainer>
            )
        : children;

    return (
        <WiredDisabled disabled={disabled}>
            <Box layout={{ flexDirection: 'column', gap: style.sectionSpacing, flexShrink: 0, ...fillLayout }}>
                {splitterVisible && (
                    <WiredFlow direction="column">
                        <WiredSplitter />
                    </WiredFlow>
                )}
                <Box layout={{ flexDirection: 'column', gap: style.sectionSpacing, alignSelf: 'stretch', paddingLeft: style.sectionLeftRightMargin, paddingRight: style.sectionLeftRightMargin }}>
                    <Box
                        visible={headerVisible}
                        layout={{ display: headerVisible ? 'flex' : 'none', flexDirection: 'row', alignItems: 'flex-start', alignSelf: 'stretch' }}
                    >
                        <Box layout={{
                            flexDirection: 'row',
                            alignItems: 'flex-start',
                            gap,
                            flexGrow: 1,
                            flexShrink: 1,
                            flexBasis: 0,
                            minWidth: 0,
                            marginRight: (!hasLeftOption || hasRightOptions) ? gap : 0,
                        }}
                        >
                            <WiredFlow direction="row">
                                <WiredText
                                    text={title}
                                    bold
                                    color={titleColor ?? undefined}
                                    mode={hasLeftOption ? 'stretch' : 'multiline'}
                                    layout={(titleYOffset > 0) ? { marginTop: titleYOffset } : undefined}
                                />
                            </WiredFlow>
                            {hasLeftOption && (
                                <WiredFlow direction="row">
                                    {headerOptionLeft}
                                </WiredFlow>
                            )}
                        </Box>
                        {hasRightOptions && (
                            <Box layout={{ flexDirection: 'row', alignItems: 'flex-start', gap, flexShrink: 0 }}>
                                <WiredFlow direction="row">
                                    {headerOptions}
                                    {sourceTypeSelector && (
                                        <WiredSourceTypeSelector
                                            options={sourceTypeSelector.options}
                                            selected={sourceTypeSelector.selected}
                                            onSelect={sourceTypeSelector.onSelect}
                                        />
                                    )}
                                    {collapsible && (
                                        <WiredCollapseExpandButton
                                            expanded={expanded}
                                            onToggle={setExpanded}
                                        />
                                    )}
                                </WiredFlow>
                            </Box>
                        )}
                    </Box>
                    {showsContent && (
                        <Box layout={{ flexDirection: 'column', alignSelf: 'stretch' }}>
                            <WiredFlow direction="column">
                                {content}
                            </WiredFlow>
                        </Box>
                    )}
                </Box>
            </Box>
        </WiredDisabled>
    );
};
