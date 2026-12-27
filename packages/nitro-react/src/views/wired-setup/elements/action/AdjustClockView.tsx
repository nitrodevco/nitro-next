/** The seconds slider counts half seconds. */
import { ADJUST_CLOCK_MAX_HALF_SECONDS, ADJUST_CLOCK_MAX_MINUTES, AdjustClockActionForm, SLIDER_CONVERTER_ECHO, SLIDER_CONVERTER_PULSES, WIRED_OPERATOR_OPTIONS, WiredElementView } from '#base/wired';

import { WiredRadioGroup } from '../../kit/WiredRadioGroup';
import { WiredSection } from '../../kit/WiredSection';
import { WiredSliderSection } from '../../kit/WiredSliderSection';

export const AdjustClockView: WiredElementView<AdjustClockActionForm> = ({ form, setForm }) => (
    <>
        <WiredSection title="${wiredfurni.params.choose_type}">
            <WiredRadioGroup
                options={[ ...WIRED_OPERATOR_OPTIONS ]}
                selected={form.operator}
                onSelect={operator => setForm({ operator })}
            />
        </WiredSection>
        <WiredSliderSection
            titleKey="wiredfurni.params.clock_minutes"
            unitKey="minutes"
            converter={SLIDER_CONVERTER_ECHO}
            min={0}
            max={ADJUST_CLOCK_MAX_MINUTES}
            step={1}
            value={form.minutes}
            onChange={minutes => setForm({ minutes })}
            showInput={false}
        />
        <WiredSliderSection
            titleKey="wiredfurni.params.clock_seconds"
            unitKey="seconds"
            converter={SLIDER_CONVERTER_PULSES}
            min={0}
            max={ADJUST_CLOCK_MAX_HALF_SECONDS}
            step={1}
            value={form.halfSeconds}
            onChange={halfSeconds => setForm({ halfSeconds })}
            showInput={false}
        />
    </>
);
