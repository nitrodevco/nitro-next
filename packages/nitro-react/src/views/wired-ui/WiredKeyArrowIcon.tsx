/** The arrow on a direction key, in the middle of it - the icon `UnknownClass_133dd9` draws in place of the key's caption. */
import { Icon } from '#base/theme';

/** The icon set's arrows for the key codes from 37: left, up, right and down. */
const ARROW_ICONS = [ 2, 1, 3, 0 ];
const LEFT_KEY = 37;
const LONG_SIDE = 10;
const SHORT_SIDE = 9;

export interface WiredKeyArrowIconProps {
    code: number;
    /** The key's size. */
    width: number;
    height: number;
    disabled: boolean;
}

export const WiredKeyArrowIcon = ({ code, width, height, disabled }: WiredKeyArrowIconProps) => {
    const index = code - LEFT_KEY;
    const vertical = (index % 2) === 1;
    const iconWidth = vertical ? SHORT_SIDE : LONG_SIDE;
    const iconHeight = vertical ? LONG_SIDE : SHORT_SIDE;

    return (
        <Icon
            variant={ARROW_ICONS[index]}
            tintColor="#000000"
            alpha={disabled ? 0.5 : 1}
            layout={{ position: 'absolute', left: Math.floor((width - iconWidth) / 2), top: Math.floor((height - iconHeight) / 2), width: iconWidth, height: iconHeight }}
        />
    );
};
