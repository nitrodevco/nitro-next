/**
 * A one-line name and a `WiredTextInput` in a row, centred on each other (`NamedTextInputPreset`).
 * The input takes what the name leaves, unless it has a static width (a `width` of 0 or more); then
 * the pair has a static width too.
 *
 * `nameWidth` pins the name's width, which is how a box lines several of these up.
 */
import { Box } from '#base/theme';

import { useWiredFillLayout } from './useWiredFillLayout';
import { WiredFlow } from './WiredFlow';
import { useWiredStyle } from './WiredStyleContext';
import { WiredText } from './WiredText';
import { WiredTextInput, WiredTextInputProps } from './WiredTextInput';

export interface WiredNamedTextInputProps extends WiredTextInputProps {
    /** The name, a literal or `${key}`. */
    name: string;
    /** The name in bold. Default `false`. */
    bold?: boolean;
    nameWidth?: number;
}

export const WiredNamedTextInput = ({ name, bold = false, nameWidth, width = -1, ...input }: WiredNamedTextInputProps) => {
    const style = useWiredStyle();
    const fillLayout = useWiredFillLayout((width >= 0) ? 'content' : undefined);

    return (
        <Box layout={{ flexDirection: 'row', alignItems: 'center', gap: style.genericHorizontalSpacing, flexShrink: 0, ...fillLayout }}>
            <WiredFlow direction="row">
                <WiredText
                    text={name}
                    bold={bold}
                    mode="stretch"
                    width={nameWidth}
                />
                <WiredTextInput
                    width={width}
                    {...input}
                />
            </WiredFlow>
        </Box>
    );
};
