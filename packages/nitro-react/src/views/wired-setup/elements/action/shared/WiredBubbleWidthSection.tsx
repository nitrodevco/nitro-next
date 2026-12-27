/** The folded "bubble width" section of the chat and bot talk actions. The id -1 is the room's default. */
import { WiredDropdown } from '#base/views/wired-setup/kit/WiredDropdown';
import { WiredSection } from '#base/views/wired-setup/kit/WiredSection';
import { CHAT_BUBBLE_WIDTHS } from '#base/wired';

const WIDTH_OPTIONS = CHAT_BUBBLE_WIDTHS.map(id => ({ id, label: `\${wiredfurni.params.show_message.bubble_width.${id}}` }));

export interface WiredBubbleWidthSectionProps {
    value: number;
    onChange: (value: number) => void;
}

export const WiredBubbleWidthSection = ({ value, onChange }: WiredBubbleWidthSectionProps) => (
    <WiredSection
        title="${wiredfurni.params.show_message.bubble_width.title}"
        collapsible
        defaultCollapsed
    >
        <WiredDropdown
            options={WIDTH_OPTIONS}
            selected={value}
            onSelect={onChange}
            caption="${wiredfurni.params.show_message.bubble_width.title}"
        />
    </WiredSection>
);
