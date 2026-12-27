/**
 * The window manager's `updating_timestamp` widget (`UpdatingTimeStampWidget`): a label saying how
 * long ago `timeStamp` was, refreshed once a minute by one timer all of them share.
 */
import { BoxLayout, ThemeText } from '@nitrodevco/nitro-theme';

import { useTranslation } from '#base/context/system';
import { useClock } from '#base/hooks';
import { GetFriendlyTime } from '#base/utils';

const UPDATE_MS = 60000;
const TEXT_COLOR = '#555555';

/** `Date.now()`, as the shared minute timer last read it. */
const useMinuteClock = () => useClock('epoch', UPDATE_MS);

export interface UpdatingTimeStampWidgetProps {
    /** In ms since the epoch. */
    timeStamp: number;
    align?: 'left' | 'center' | 'right';
    layout?: BoxLayout;
}

export const UpdatingTimeStampWidget = ({ timeStamp, align, layout }: UpdatingTimeStampWidgetProps) => {
    const t = useTranslation();
    const clock = useMinuteClock();
    const seconds = Math.max(0, (clock - Math.abs(timeStamp)) / 1000);

    return (
        <ThemeText
            text={GetFriendlyTime(t, seconds, '.ago', 1)}
            textStyle="il_regular"
            textOptions={{ fill: TEXT_COLOR, align }}
            verticalAlign="top"
            layout={layout}
        />
    );
};
