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
import { WiredHolderKey, WiredStyle } from '#base/wired';

import { WiredAlignCenter } from './kit/WiredAlignCenter';
import { WiredSimpleList } from './kit/WiredSimpleList';
import { WiredSourceTypeSelector } from './kit/WiredSourceTypeSelector';
import { WiredSpacing } from './kit/WiredSpacing';
import { WiredStaticBitmap } from './kit/WiredStaticBitmap';
import { WiredText } from './kit/WiredText';
import { WiredTextualButton } from './kit/WiredTextualButton';

const ILLUMINA_NAME_COLOR = '#494949';
const ILLUMINA_TYPE_FONT_SIZE = 11;
const ILLUMINA_NAME_SPACING = -2;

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
}

/** Only the first two pieces are kept, as with AS3's `split(":", 2)`. */
const getNameParts = (name: string): [ string, string ] => {
    const parts = name.split(':').slice(0, 2);

    while (parts.length < 2) parts.push('');

    return [ parts[0].toUpperCase(), parts[1].replace(/^ +/, '') ];
};

export const WiredSetupHeader = ({ style, name, holder, buttonText, buttonVisible, onButton, sourceTypeSelector }: WiredSetupHeaderProps) => {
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
        const [ typeName, elementName ] = getNameParts(name);

        // `spacing = -2`: each line overlaps the one above by 2px. A flex gap is never negative
        // (Yoga clamps it to 0), so the overlap is each later line's own margin.
        nameElement = (
            <WiredSimpleList
                spacing={0}
                layout={{ marginLeft: 3 }}
            >
                <WiredSpacing
                    vertical
                    size={3}
                />
                <WiredText
                    text={typeName}
                    bold
                    fontSize={ILLUMINA_TYPE_FONT_SIZE}
                    layout={{ marginTop: ILLUMINA_NAME_SPACING }}
                />
                <WiredText
                    text={elementName}
                    bold
                    fontSize={style.headerNameFontSize}
                    color={ILLUMINA_NAME_COLOR}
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
