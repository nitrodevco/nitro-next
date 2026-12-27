/**
 * A one-line name and a `WiredNumberInput` in a row (`NamedNumberInputPreset`). The name is lowered
 * by the style's `namedInputOffset`, which in Flash overwrites `namedTextYOffset`. The input takes
 * what the name leaves, unless it has a static width; then the pair is as wide as both and static
 * too.
 *
 * `nameWidth` pins the name's width, which is how a box lines several of these up.
 */
import { Box } from '#base/theme';

import { useWiredFillLayout } from './useWiredFillLayout';
import { WiredFlow } from './WiredFlow';
import { WiredNumberInput, WiredNumberInputProps } from './WiredNumberInput';
import { useWiredStyle } from './WiredStyleContext';
import { WiredText } from './WiredText';

export interface WiredNamedNumberInputProps extends WiredNumberInputProps {
    /** The name, a literal or `${key}`. */
    name: string;
    /** The name in bold. Default `false`. */
    bold?: boolean;
    nameWidth?: number;
}

export const WiredNamedNumberInput = ({ name, bold = false, nameWidth, width = 45, ...input }: WiredNamedNumberInputProps) => {
    const style = useWiredStyle();
    const fillLayout = useWiredFillLayout((width >= 0) ? 'content' : undefined);

    return (
        <Box layout={{ flexDirection: 'row', alignItems: 'flex-start', gap: style.genericHorizontalSpacing, flexShrink: 0, ...fillLayout }}>
            <WiredFlow direction="row">
                <WiredText
                    text={name}
                    bold={bold}
                    mode="stretch"
                    width={nameWidth}
                    layout={{ marginTop: style.namedInputOffset }}
                />
                <WiredNumberInput
                    width={width}
                    {...input}
                />
            </WiredFlow>
        </Box>
    );
};
