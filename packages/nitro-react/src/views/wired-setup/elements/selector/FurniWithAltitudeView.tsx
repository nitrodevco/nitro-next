/** The altitude slider counts hundredths. */
import { FURNI_WITH_ALTITUDE_MAX, FurniWithAltitudeSelectorForm, SLIDER_CONVERTER_HUNDREDTH, WiredElementView } from '#base/wired';

import { WiredSliderSection } from '../../kit/WiredSliderSection';
import { ComparisonSection } from '../shared/ComparisonSection';

export const FurniWithAltitudeView: WiredElementView<FurniWithAltitudeSelectorForm> = ({ form, setForm }) => (
    <>
        <ComparisonSection
            selected={form.comparison}
            onSelect={comparison => setForm({ comparison })}
        />
        <WiredSliderSection
            titleKey="wiredfurni.params.setaltitude"
            unitKey="altitude"
            converter={SLIDER_CONVERTER_HUNDREDTH}
            min={0}
            max={FURNI_WITH_ALTITUDE_MAX}
            step={1}
            value={form.altitude}
            onChange={altitude => setForm({ altitude })}
        />
    </>
);
