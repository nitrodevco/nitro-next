/**
 * The red "new items" count (`unseen_item_counter_xml`). It is as wide as its text and keeps its
 * right edge, so the caller places it by that edge. Above 0 it shows the number, below 0 a blank (a
 * count shown without a number), and 0 hides it.
 */
import { Border, BoxLayout, ThemeText } from '#base/theme';

export interface UnseenItemCounterViewProps {
    count: number;
    layout?: BoxLayout;
}

export const UnseenItemCounterView = ({ count, layout }: UnseenItemCounterViewProps) => {
    if (!count) return null;

    return (
        <Border
            variant="7"
            name="unseen_item_container"
            tintColor="#ee2924"
            layout={{ flexDirection: 'row', alignItems: 'flex-start', height: 18, paddingLeft: 4, paddingRight: 4, flexShrink: 0, ...layout }}
        >
            <ThemeText
                text={(count < 0) ? ' ' : count.toString()}
                textStyle="il_regular_white"
                flashFormat={{ bold: true }}
                name="count"
                verticalAlign="top"
            />
        </Border>
    );
};
