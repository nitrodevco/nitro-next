import { Children, ReactNode } from 'react';

import { ThemeText } from '../ThemeText';
import { TextStyleKey } from './textStyles';

type WrapTextOptions = { textStyle?: TextStyleKey; textColor?: string; alpha?: number };

const wrapChild = (child: ReactNode, text: WrapTextOptions | undefined): ReactNode => {
    if (typeof child !== 'string' && typeof child !== 'number') return child;

    if (typeof child === 'string' && child.trim() === '') return null;

    return (
        <ThemeText
            text={String(child)}
            textStyle={text?.textStyle}
            textOptions={{ fill: text?.textColor }}
            alpha={text?.alpha}
        />
    );
};

/** Bails out early for a single non-text child, the common case, as `Children.map` always clones. */
export const wrapTextChildren = (children: ReactNode, text?: WrapTextOptions): ReactNode => {
    if (typeof children === 'string' || typeof children === 'number') return wrapChild(children, text);

    if (!Array.isArray(children)) return children;

    return Children.map(children, child => wrapChild(child, text));
};
