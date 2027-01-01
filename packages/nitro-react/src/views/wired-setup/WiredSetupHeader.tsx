/**
 * The dialog's header (`HeaderPreset`). Volter styles show the holder's type icon and the whole
 * name; the others split the name on its first colon and show the first part in small upper case
 * over the rest.
 *
 * Under the name there may be one textual button and the element's source type selector. Under a
 * visible button the bottom padding is `headerBottomMarginWithLink`.
 *
 * Flash has no header for ubuntu. Ubuntu is not offered as a setup style, and would get the illumina
 * face here.
 */
import { Container } from 'pixi.js';
import { Ref } from 'react';

import { WiredHolderKey, WiredStyle } from '#base/wired';

import { WiredAlignCenter } from './kit/WiredAlignCenter';
import { WiredSimpleList } from './kit/WiredSimpleList';
import { WiredSourceTypeSelector } from './kit/WiredSourceTypeSelector';
import { WiredSpacing } from './kit/WiredSpacing';
import { WiredStaticBitmap } from './kit/WiredStaticBitmap';
import { WiredText } from './kit/WiredText';
import { WiredTextualButton } from './kit/WiredTextualButton';
import { getWiredNameParts, ILLUMINA_NAME_LEFT, ILLUMINA_NAME_SPACING, ILLUMINA_NAME_TOP, ILLUMINA_TYPE_FONT_SIZE } from './wiredHeaderName';

export interface WiredSetupHeaderSourceTypeSelector {
    options: number[];
    selected: number;
    onSelect: (sourceType: number) => void;
}

export interface WiredSetupHeaderProps {
    style: WiredStyle;
    /** The furni's localized name, or `NAME: <type id>`. */
    name: string;
    holder: WiredHolderKey;
    /** Already localized; absent for `BUTTON_MODE_NONE`. */
    buttonText?: string;
    buttonVisible: boolean;
    onButton: () => void;
    sourceTypeSelector?: WiredSetupHeaderSourceTypeSelector;
    /** The illumina name's box, for `wiredHeaderNameRect`. */
    nameRef?: Ref<Container>;
}

export const WiredSetupHeader = ({ style, name, holder, buttonText, buttonVisible, onButton, sourceTypeSelector, nameRef }: WiredSetupHeaderProps) => {
    const showButton = (buttonText !== undefined) && buttonVisible;

    let nameElement;

    if (style.isVolter) {
        nameElement = (
            <WiredSimpleList vertical={false}>
                <WiredStaticBitmap asset={`habbo-window-manager-com/wired_type_icons_icon_${holder}`} />
                <WiredText
                    text={name}
                    bold
                    wrap={false}
                    fontSize={style.headerNameFontSize}
                />
            </WiredSimpleList>
        );
    } else {
        const [ typeName, elementName ] = getWiredNameParts(name);

        // `spacing = -2`: each line overlaps the one above by 2px. A flex gap is never negative
        // (Yoga clamps it to 0), so the overlap is each later line's own margin.
        nameElement = (
            <WiredSimpleList
                spacing={0}
                ref={nameRef}
                layout={{ marginLeft: ILLUMINA_NAME_LEFT }}
            >
                <WiredSpacing
                    vertical
                    size={ILLUMINA_NAME_TOP}
                />
                <WiredText
                    text={typeName}
                    bold
                    fontSize={ILLUMINA_TYPE_FONT_SIZE}
                    color={style.headerTypeColor}
                    layout={{ marginTop: ILLUMINA_NAME_SPACING }}
                />
                <WiredText
                    text={elementName}
                    bold
                    fontSize={style.headerNameFontSize}
                    color={style.headerNameColor}
                    layout={{ marginTop: ILLUMINA_NAME_SPACING }}
                />
            </WiredSimpleList>
        );
    }

    return (
        <WiredSimpleList layout={{
            paddingLeft: style.headerMargin,
            paddingRight: style.headerMargin,
            paddingTop: style.headerMargin,
            paddingBottom: showButton ? style.headerBottomMarginWithLink : style.headerMargin,
        }}
        >
            {sourceTypeSelector
                ? (
                        <WiredSimpleList
                            vertical={false}
                            centerVertically
                        >
                            {nameElement}
                            <WiredSourceTypeSelector
                                options={sourceTypeSelector.options}
                                selected={sourceTypeSelector.selected}
                                onSelect={sourceTypeSelector.onSelect}
                            />
                        </WiredSimpleList>
                    )
                : nameElement}
            {showButton && (
                <WiredAlignCenter>
                    <WiredTextualButton
                        text={buttonText}
                        onPress={onButton}
                    />
                </WiredAlignCenter>
            )}
        </WiredSimpleList>
    );
};
