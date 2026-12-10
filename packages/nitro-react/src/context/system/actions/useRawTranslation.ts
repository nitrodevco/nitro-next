import { useSystemStore } from '../useSystemStore';

/**
 * Build 136's `CoreLocalizationManager.getRawValue` (`raw`) and `unk_003f47` (`boot`) for a view:
 * a key's text in the active `:lang` definition's own texts - or, while none is active, the text
 * shown - and a key's text in the boot's hotel texts. The view re-renders when either the
 * definition's texts or the texts shown change.
 *
 * A text the new language lacks keeps the old one's among the texts shown; what build 136 reads
 * raw - poster names, the inventory's wallpaper, floor and landscape names, its sort options, the
 * room tools' zoom text - falls back on the boot's text instead (`textInLanguage`).
 */
export const useRawTranslation = () => {
    const languageTexts = useSystemStore(x => x.languageTexts);
    const languageCode = useSystemStore(x => x.languageCode);

    useSystemStore(x => x.localizations);

    const raw = useSystemStore(x => x.getRawLocalizationValue);
    const boot = useSystemStore(x => x.getBootLocalizationValue);

    /** `getRawValue(key, unk_003f47(key, defaultValue))`: the language's text, else the boot's, else `defaultValue`. */
    const textInLanguage = (key: string, defaultValue: string = '') => raw(key, boot(key, defaultValue));

    /** `GroupItem.unk_56a2bc`: the active definition's language when its own texts have the key, else none. */
    const languageOf = (key: string) => (languageTexts?.[key] ? languageCode : undefined);

    return { raw, boot, textInLanguage, languageOf };
};
