/**
 * A section whose content is a `WiredSlider`, titled by `titleKey` (`SliderSection`).
 *
 * - With `showInput` and no `headerOptionLeft` of the caller's, a `WiredNumberInput` sits after the
 *   title, the title lowered by the style's `namedInputOffset`; typing moves the slider and the
 *   slider rewrites the number.
 * - Without it the title carries the value: `titleKey` localized with `%<unitKey>%` replaced by
 *   `converter.toText(value)`.
 *
 * Controlled: `value` is the slider's int, `onChange` gets it from the slider and the input alike.
 * Converters are in `#base/wired`.
 */
import { useTranslation } from '#base/context/system';
import { WiredSliderConverter } from '#base/wired';

import { WiredNumberInput } from './WiredNumberInput';
import { WiredSection, WiredSectionProps } from './WiredSection';
import { WiredSlider } from './WiredSlider';
import { useWiredStyle } from './WiredStyleContext';

const INPUT_WIDTH = 40;

export interface WiredSliderSectionProps {
    /** A localization key, not `${...}` wrapped. */
    titleKey: string;
    /**
     * The name of the `%name%` placeholder in `titleKey` that takes the value when there is no
     * input; not a localization key.
     */
    unitKey: string;
    converter: WiredSliderConverter;
    min: number;
    max: number;
    step: number;
    value: number;
    onChange: (value: number) => void;
    /** Default `true`. */
    showInput?: boolean;
    /**
     * The section's other props (collapsible, a source type selector, header options,
     * `headerOptionLeft`, ...).
     */
    sectionProps?: Partial<WiredSectionProps>;
}

export const WiredSliderSection = ({ titleKey, unitKey, converter, min, max, step, value, onChange, showInput = true, sectionProps }: WiredSliderSectionProps) => {
    const style = useWiredStyle();
    const t = useTranslation();
    const withInput = showInput && !sectionProps?.headerOptionLeft;
    const title = showInput ? t(titleKey, titleKey) : t(titleKey, '', { [unitKey]: converter.toText(value) });

    return (
        <WiredSection
            {...sectionProps}
            title={title}
            headerOptionLeft={withInput
                ? (
                        <WiredNumberInput
                            value={value}
                            onChange={onChange}
                            min={min}
                            max={max}
                            width={INPUT_WIDTH}
                            precision={converter.precision}
                            endsWithFive={converter.endsWithFive}
                        />
                    )
                : sectionProps?.headerOptionLeft}
            titleYOffset={withInput ? style.namedInputOffset : sectionProps?.titleYOffset}
        >
            <WiredSlider
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={onChange}
            />
        </WiredSection>
    );
};
