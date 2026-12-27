/**
 * The "level N needs X xp" lines under a level-up addon's formula, one per previewed level
 * (`LevelXpPreviewPreset`).
 *
 * A level the formula never reaches (no entry in `xps`) reads "Unreachable level", and an xp beyond
 * a signed 64-bit integer "Out of bounds". Both literals are Flash's. Before the first preview every
 * line shows 0.
 */
import { useTranslation } from '#base/context/system';

import { WiredHtml } from './WiredHtml';
import { WiredSimpleList } from './WiredSimpleList';
import { useWiredStyle } from './WiredStyleContext';

/** The largest signed 64-bit integer, as the double Flash holds it in. */
const MAX_XP = 9223372036854776000;

export interface WiredLevelXpPreviewProps {
    /** E.g. `[ 1, 2, 3, 5, 10, 20 ]`. */
    levels: readonly number[];
    /** The xp each previewed level needs, by index; `null` until the element has computed a preview. */
    xps: readonly number[] | null;
}

export const WiredLevelXpPreview = ({ levels, xps }: WiredLevelXpPreviewProps) => {
    const t = useTranslation();
    const style = useWiredStyle();

    const yellow = (text: string): string => `<font color="${style.yellowTextColor ?? '#000000'}">${text}</font>`;

    const xpText = (index: number): string => {
        if (!xps) return '0';

        if (index >= xps.length) return 'Unreachable level';

        return (xps[index] > MAX_XP) ? 'Out of bounds' : Math.round(xps[index]).toString();
    };

    return (
        <WiredSimpleList spacing={1}>
            {levels.map((level, index) => (
                <WiredHtml
                    key={level}
                    text={t('wiredfurni.params.levelup.preview.entry', '', { lvl: yellow(String(level)), xp: yellow(xpText(index)) })}
                    mode="stretch"
                />
            ))}
        </WiredSimpleList>
    );
};
