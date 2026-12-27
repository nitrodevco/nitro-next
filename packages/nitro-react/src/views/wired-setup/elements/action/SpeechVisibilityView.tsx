/** "Speech visibility". It warns unless the stack has what the box needs. */
import { SPEECH_VISIBILITY_COLORS } from '#base/chat';
import { type SpeechVisibilityActionForm, type WiredElementView } from '#base/wired';

import { WiredColorPalette } from '../../kit/WiredColorPalette';
import { WiredSection } from '../../kit/WiredSection';
import { WiredUsageInfoSection } from '../../kit/WiredUsageInfoSection';
import { WiredUsageWarningSection } from '../../kit/WiredUsageWarningSection';

export const SpeechVisibilityView: WiredElementView<SpeechVisibilityActionForm> = ({ form, setForm, triggerable }) => (
    <>
        <WiredUsageWarningSection
            text="${wiredfurni.params.speech_visibility.warning}"
            visible={!triggerable.wiredContext.speechVisibilityEnabled}
        />
        <WiredUsageInfoSection text="${wiredfurni.params.speech_visibility.usage_info}" />
        <WiredSection title="${wiredfurni.params.speech_visibility.indicator_color}">
            <WiredColorPalette
                colors={SPEECH_VISIBILITY_COLORS}
                color={form.color}
                onSelect={color => setForm({ color })}
            />
        </WiredSection>
    </>
);
