/**
 * The ubuntu skin's 22x22 "+" button (`plus_button_skin_3`), used by the chest's capacity upgrade
 * and the rule editor. It shows no hand cursor, as Flash disables it on the chest's. The region
 * around it carries the tooltip, which shows at once, even when the button is disabled.
 */
import { IconButton, Region } from '#base/theme';

export interface WiredTradingPlusButtonProps {
    disabled?: boolean;
    /** Already translated. */
    tooltip?: string;
    onPress: () => void;
}

export const WiredTradingPlusButton = ({ disabled = false, tooltip, onPress }: WiredTradingPlusButtonProps) => (
    <Region
        tooltip={tooltip || undefined}
        tooltipDelay={0}
        layout={{ width: 22, height: 22, flexShrink: 0 }}
    >
        <IconButton
            variant="3"
            disabled={disabled}
            onPointerTap={onPress}
        />
    </Region>
);
