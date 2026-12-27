/** The style's `container_button` around a preset (`ContainerButtonPreset`). */
import { ReactNode } from 'react';

import { Box, ContainerButton } from '#base/theme';

import { useWiredCaption } from './useWiredCaption';
import { useWiredDisabled, wiredDisabledAlpha } from './useWiredDisabled';
import { useWiredFillLayout } from './useWiredFillLayout';
import { WiredFlow } from './WiredFlow';
import { useWiredStyle } from './WiredStyleContext';

export interface WiredContainerButtonProps {
    onPress: () => void;
    /** `true` (the default): as wide as its content plus the padding. `false` makes it fill. */
    stretch?: boolean;
    /** A literal or `${key}`. */
    tooltip?: string;
    disabled?: boolean;
    children?: ReactNode;
}

export const WiredContainerButton = ({ onPress, stretch = true, tooltip, disabled = false, children }: WiredContainerButtonProps) => {
    const style = useWiredStyle();
    const caption = useWiredCaption();
    const isDisabled = useWiredDisabled(disabled);
    const fillLayout = useWiredFillLayout(stretch ? 'content' : undefined);

    return (
        <Box
            alpha={wiredDisabledAlpha(isDisabled)}
            layout={{ flexDirection: 'row', flexShrink: 0, ...fillLayout }}
        >
            <ContainerButton
                variant={style.templates.containerButton.variant}
                disabled={isDisabled}
                tooltip={tooltip ? caption(tooltip) : undefined}
                onPointerTap={onPress}
                layout={{
                    flexDirection: 'column',
                    flexGrow: stretch ? 0 : 1,
                    paddingLeft: style.containerButtonPaddingLeft,
                    paddingRight: style.containerButtonPaddingLeft,
                    paddingTop: style.containerButtonPaddingTop,
                    paddingBottom: style.containerButtonPaddingTop,
                }}
            >
                <WiredFlow direction="column">
                    {children}
                </WiredFlow>
            </ContainerButton>
        </Box>
    );
};
