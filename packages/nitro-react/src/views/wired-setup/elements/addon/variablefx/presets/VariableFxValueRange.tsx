/**
 * The "value range" section: the minimum and maximum inputs, hidden for the categories without a
 * range.
 *
 * The inputs hold their own values. Sanitising may move the state's maximum above the minimum
 * without rewriting the input, as Flash leaves it.
 */
import { WIRED_INT_MAX, WIRED_INT_MIN } from '#base/wired';

import { WiredNumberInput } from '../../../../kit/WiredNumberInput';
import { WiredSection } from '../../../../kit/WiredSection';
import { WiredSimpleList } from '../../../../kit/WiredSimpleList';
import { useWiredStyle } from '../../../../kit/WiredStyleContext';
import { WiredText } from '../../../../kit/WiredText';

const MIN_LABEL_WIDTH = 26;
const DASH_WIDTH = 8;
const MAX_LABEL_WIDTH = 30;

export interface VariableFxValueRangeProps {
    /** Hidden, the section keeps its place in the frame's list. */
    visible: boolean;
    min: number;
    max: number;
    onChange: (min: number, max: number) => void;
}

export const VariableFxValueRange = ({ visible, min, max, onChange }: VariableFxValueRangeProps) => {
    const style = useWiredStyle();

    return (
        <WiredSection
            keepsFirstSplitter
            title="${wiredfurni.params.variablefx.value_range}"
            visible={visible}
        >
            <WiredSimpleList>
                <WiredText
                    text="${wiredfurni.params.variablefx.value_range.info}"
                    color={style.softTextColor}
                />
                <WiredSimpleList
                    vertical={false}
                    centerVertically
                >
                    <WiredText
                        text="Min:"
                        mode="stretch"
                        width={MIN_LABEL_WIDTH}
                    />
                    <WiredNumberInput
                        value={min}
                        onChange={value => onChange(value, max)}
                        min={WIRED_INT_MIN}
                        max={WIRED_INT_MAX}
                        width={-1}
                    />
                    <WiredText
                        text="-"
                        mode="stretch"
                        width={DASH_WIDTH}
                    />
                    <WiredText
                        text="Max:"
                        mode="stretch"
                        width={MAX_LABEL_WIDTH}
                    />
                    <WiredNumberInput
                        value={max}
                        onChange={value => onChange(min, value)}
                        min={WIRED_INT_MIN}
                        max={WIRED_INT_MAX}
                        width={-1}
                    />
                </WiredSimpleList>
            </WiredSimpleList>
        </WiredSection>
    );
};
