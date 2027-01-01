/** The rules a new avatar's name is held to before the server is asked about it. */

export interface AvatarNameRules {
    minLength: number;
    maxLength: number;
    /** The characters a name may have besides letters and digits. */
    allowedCharacters: string;
    /** Letters and digits outside ASCII are refused; otherwise those of Latin Extended-A are fine. */
    asciiOnly: boolean;
}

export type AvatarNameProblem = 'tooShort' | 'tooLong' | 'characters';

/** The last character code a letter or digit may have. */
const LAST_ASCII = 127;
const LAST_LATIN = 377;

/** An empty name has no problem yet. */
export const findAvatarNameProblem = (name: string, { minLength, maxLength, allowedCharacters, asciiOnly }: AvatarNameRules): AvatarNameProblem | undefined => {
    if (!name) return undefined;
    if (name.length < minLength) return 'tooShort';
    if (name.length > maxLength) return 'tooLong';

    const last = asciiOnly ? LAST_ASCII : LAST_LATIN;

    for (const character of name) {
        if (!allowedCharacters.includes(character) && ((character.charCodeAt(0) > last) || !/[\p{L}\p{Nd}]/u.test(character))) return 'characters';
    }

    return undefined;
};
