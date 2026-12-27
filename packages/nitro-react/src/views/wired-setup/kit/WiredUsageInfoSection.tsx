/**
 * A collapsible section of help text in the style's `softTextColor` (`UsageInfoSection`). It starts
 * expanded, or folded with `collapsed`.
 */
import { useTranslation } from '#base/context/system';

import { WiredSection } from './WiredSection';
import { useWiredStyle } from './WiredStyleContext';
import { WiredText } from './WiredText';

export interface WiredUsageInfoSectionProps {
    /** A literal or `${key}`. */
    text: string;
    /** Starts folded. Default `false`. */
    collapsed?: boolean;
    /** A literal or `${key}`. Default: `wiredfurni.params.general_box_info`. */
    title?: string;
}

export const WiredUsageInfoSection = ({ text, collapsed = false, title }: WiredUsageInfoSectionProps) => {
    const style = useWiredStyle();
    const t = useTranslation();

    return (
        <WiredSection
            title={title ?? t('wiredfurni.params.general_box_info', 'general_box_info')}
            collapsible
            defaultCollapsed={collapsed}
        >
            <WiredText
                text={text}
                color={style.softTextColor}
            />
        </WiredSection>
    );
};
