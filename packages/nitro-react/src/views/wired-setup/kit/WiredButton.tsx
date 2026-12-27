/**
 * The style's `button` with a caption. `WIRED_BUTTON_SCALE` (the default) is as wide as the room it
 * is given, and shares a `WiredButtonRow`; `WIRED_BUTTON_STRETCH` is as wide as its caption needs.
 */
import { Box, Button } from '#base/theme';

import { useWiredCaption } from './useWiredCaption';
import { useWiredDisabled, wiredDisabledAlpha } from './useWiredDisabled';
import { useWiredFillLayout } from './useWiredFillLayout';
import { WIRED_BUTTON_SCALE, WIRED_BUTTON_STRETCH } from './wiredButtonModes';
import { useWiredStyle } from './WiredStyleContext';

export interface WiredButtonProps {
    /** A literal or `${key}`. */
    label: string;
    onPress: () => void;
    disabled?: boolean;
    /** `WIRED_BUTTON_SCALE` (the default) or `WIRED_BUTTON_STRETCH`; see `wiredButtonModes`. */
    kind?: number;
    /** A literal or `${key}`. */
    tooltip?: string;
}

export const WiredButton = ({ label, onPress, disabled = false, kind = WIRED_BUTTON_SCALE, tooltip }: WiredButtonProps) => {
    const { button } = useWiredStyle().templates;
    const caption = useWiredCaption();
    const isDisabled = useWiredDisabled(disabled);
    const stretches = (kind === WIRED_BUTTON_STRETCH);
    const fillLayout = useWiredFillLayout(stretches ? 'content' : undefined);

    return (
        <Box
            alpha={wiredDisabledAlpha(isDisabled)}
            layout={{ flexDirection: 'row', flexShrink: 0, ...fillLayout }}
        >
            <Button
                variant={button.variant}
                textStyle={button.textStyle}
                disabled={isDisabled}
                tooltip={tooltip ? caption(tooltip) : undefined}
                onPointerTap={onPress}
                layout={{ height: button.height, minHeight: button.height, minWidth: button.width, flexGrow: stretches ? 0 : 1, flexShrink: 0 }}
            >
                {caption(label)}
            </Button>
        </Box>
    );
};
