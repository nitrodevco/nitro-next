/**
 * A one-line name and a `WiredDropdown` in a row, centred on its height (`NamedDropdownPreset`). As
 * in Flash, the centring overrides the `namedDropdownOffset` set on the name. The dropdown takes
 * what the name leaves, unless it has a static width; then the pair has one too.
 *
 * `nameWidth` pins the name's width, which is how a box lines several of these up.
 */
import { WiredDropdown, WiredDropdownProps } from './WiredDropdown';
import { WiredSimpleList } from './WiredSimpleList';
import { WiredText } from './WiredText';

export interface WiredNamedDropdownProps extends WiredDropdownProps {
    /** The name, a literal or `${key}`. */
    name: string;
    /** The name in bold. Default `false`. */
    bold?: boolean;
    nameWidth?: number;
}

export const WiredNamedDropdown = ({ name, bold = false, nameWidth, width = -1, ...dropdown }: WiredNamedDropdownProps) => {
    return (
        <WiredSimpleList
            vertical={false}
            centerVertically
            staticWidth={(width >= 0) ? 'content' : undefined}
        >
            <WiredText
                text={name}
                bold={bold}
                mode="stretch"
                width={nameWidth}
            />
            <WiredDropdown
                width={width}
                {...dropdown}
            />
        </WiredSimpleList>
    );
};
