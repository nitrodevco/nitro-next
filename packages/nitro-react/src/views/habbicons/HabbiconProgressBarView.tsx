/**
 * One of the hub's three progress bars (`HabbiconProgressBarView`). It is drawn over the layout's
 * bar, whose children its owner hides, so it animates without laying the whole hub out again.
 *
 * A new `resetKey` or `animate` false snaps the bar; otherwise it glides there.
 */
import { GetTicker } from '@nitrodevco/nitro-renderer';
import { Ticker } from 'pixi.js';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { findTemplateChild, TemplateWindow, useTemplate } from '#base/theme';

import { HabbiconProgressBar, habbiconProgressWidths } from './habbiconProgressAnimation';
import { HABBICON_VIEW_TEMPLATE } from './habbiconTemplate';

export interface HabbiconProgressBarViewProps {
    /** The bar's window in the layout. */
    part: 'album_progress_bar' | 'set_progress_bar' | 'set_row_progress_bar';
    ratio: number;
    animate: boolean;
    resetKey: string;
}

export const HabbiconProgressBarView = ({ part, ratio, animate, resetKey }: HabbiconProgressBarViewProps) => {
    const [ bar ] = useState(() => new HabbiconProgressBar(ratio));
    // What the bar shows, published after each change: the bar itself is mutable.
    const [ drawn, setDrawn ] = useState(() => ({ value: bar.value, color: bar.color, updating: bar.isUpdating }));
    const shown = useRef({ ratio, resetKey });
    const publish = useCallback(() => setDrawn({ value: bar.value, color: bar.color, updating: bar.isUpdating }), [ bar ]);

    useLayoutEffect(() => {
        const last = shown.current;

        if ((last.ratio === ratio) && (last.resetKey === resetKey)) return;

        shown.current = { ratio, resetKey };

        if ((last.resetKey !== resetKey) || !animate) bar.snap(ratio);
        else bar.setTarget(ratio);

        publish();
    }, [ ratio, resetKey, animate, bar, publish ]);

    // The bar's full width is its width in the layout.
    const template = useTemplate(HABBICON_VIEW_TEMPLATE);
    const widths = habbiconProgressWidths(drawn.value, (template && findTemplateChild(template.elements, part)?.width) ?? 0);

    useEffect(() => {
        if (!drawn.updating) return;

        const update = (ticker: Ticker) => {
            bar.update(ticker.deltaMS);
            publish();
        };

        GetTicker().add(update);

        return () => {
            GetTicker().remove(update);
        };
    }, [ drawn.updating, bar, publish ]);

    return (
        <TemplateWindow
            id={HABBICON_VIEW_TEMPLATE}
            part={part}
            bindings={{
                progress: { visible: widths.progress > 0 },
                fill: { color: drawn.color },
            }}
            arrange={({ find }) => {
                find('progress')?.setWidth(widths.progress);
                find('fill')?.setWidth(widths.fill);
                find('highlight')?.setWidth(widths.highlight);
            }}
        />
    );
};
