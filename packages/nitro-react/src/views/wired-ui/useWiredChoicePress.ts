/**
 * Which of a cutscene's choices looks hovered or pressed - the states build 140's `UnknownClass_220b04` puts
 * a choice in: pressed while the button that went down on it is down and the pointer is over it.
 */
import { useEffect, useState } from 'react';

import type { TemplateBinding } from '#base/theme';
import { CUTSCENE_CHOICE_VARIANTS } from '#base/theme';

export const useWiredChoicePress = () => {
    const [ over, setOver ] = useState<string | null>(null);
    const [ down, setDown ] = useState<string | null>(null);

    useEffect(() => {
        if (down === null) return;

        const release = () => setDown(null);

        window.addEventListener('pointerup', release);
        window.addEventListener('pointercancel', release);

        return () => {
            window.removeEventListener('pointerup', release);
            window.removeEventListener('pointercancel', release);
        };
    }, [ down ]);

    const isPressed = (key: string) => (over === key) && (down === key);

    return {
        isPressed,
        /** The choice's border, by the state it is in. */
        variantOf: (key: string) => (isPressed(key) ? CUTSCENE_CHOICE_VARIANTS.pressed : ((over === key) ? CUTSCENE_CHOICE_VARIANTS.hovering : CUTSCENE_CHOICE_VARIANTS.default)),
        handlersOf: (key: string): TemplateBinding => ({
            onPointerOver: () => setOver(key),
            onPointerOut: () => setOver(current => ((current === key) ? null : current)),
            onPointerDown: () => {
                setOver(key);
                setDown(key);
            },
        }),
    };
};
