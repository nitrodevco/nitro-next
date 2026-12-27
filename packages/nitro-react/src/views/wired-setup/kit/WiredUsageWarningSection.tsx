/**
 * A collapsible, initially expanded warning section whose text is in the style's `redTextColor`
 * (`UsageWarningSection`).
 */
import { useTranslation } from '#base/context/system';

import { WiredSection } from './WiredSection';
import { useWiredStyle } from './WiredStyleContext';
import { WiredText } from './WiredText';

export interface WiredUsageWarningSectionProps {
    /** A literal or `${key}`. */
    text: string;
    /** Default `true`. */
    visible?: boolean;
}

export const WiredUsageWarningSection = ({ text, visible }: WiredUsageWarningSectionProps) => {
    const style = useWiredStyle();
    const t = useTranslation();

    return (
        <WiredSection
            title={t('wiredfurni.params.general_box_warning', 'general_box_warning')}
            collapsible
            visible={visible}
        >
            <WiredText
                text={text}
                color={style.redTextColor}
            />
        </WiredSection>
    );
};
