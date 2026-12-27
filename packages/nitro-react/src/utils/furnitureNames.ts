/**
 * Furni names in the language `:lang` activated: which classes a furnidata file renames, how such a
 * name is laid over the furnidata entry, and the case a search folds it to.
 */
import { IFurnitureData } from '@nitrodevco/nitro-api';

/** Floor and wall names by furnidata class name (`fullName`, colour index and all). */
export interface FurnitureNames {
    readonly floor: ReadonlyMap<string, string>;
    readonly wall: ReadonlyMap<string, string>;
}

/** A name is kept only if non-empty once trimmed and not the class name itself. */
const addName = (names: Map<string, string>, className: string | undefined, name: string | undefined) => {
    const trimmed = name?.trim();

    if (className && trimmed && (trimmed !== className)) names.set(className, trimmed);
};

interface FurnitureNameEntry {
    classname?: string;
    name?: string;
}

/** `furnitype` is an array or one entry. */
const addJsonNames = (section: { furnitype?: FurnitureNameEntry | FurnitureNameEntry[] } | undefined, names: Map<string, string>) => {
    const types = section?.furnitype;

    for (const type of (Array.isArray(types) ? types : ((types == null) ? [] : [ types ]))) addName(names, type.classname, type.name);
};

const XML_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'' };

/** Reads entity and character references and unwraps a CDATA section. */
const decodeXml = (value: string) => value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (entity, reference: string) => {
        if (reference[0] !== '#') return XML_ENTITIES[reference.toLowerCase()] ?? entity;

        const code = (reference[1].toLowerCase() === 'x') ? parseInt(reference.slice(2), 16) : parseInt(reference.slice(1), 10);

        return Number.isFinite(code) ? String.fromCodePoint(code) : entity;
    });

/** Every `furnitype` of every `<section>`: its `classname` attribute and `name` child. */
const addXmlNames = (xml: string, section: string, names: Map<string, string>) => {
    for (const [ , body ] of xml.matchAll(new RegExp(`<${section}\\b[^>]*>([\\s\\S]*?)</${section}>`, 'g'))) {
        for (const [ , attributes, content ] of body.matchAll(/<furnitype\b([^>]*?)(?:\/>|>([\s\S]*?)<\/furnitype>)/g)) {
            const className = /\bclassname\s*=\s*(?:"([^"]*)"|'([^']*)')/.exec(attributes);
            const name = /<name\b[^>]*>([\s\S]*?)<\/name>/.exec(content ?? '');

            addName(names, className ? decodeXml(className[1] ?? className[2]) : undefined, name ? decodeXml(name[1]) : undefined);
        }
    }
};

/** JSON when the trimmed text starts with `{`, XML otherwise. Throws when the file renames no class. */
export const parseFurnitureNames = (text: string): FurnitureNames => {
    const body = text.trim();
    const floor = new Map<string, string>();
    const wall = new Map<string, string>();

    if (body.startsWith('{')) {
        const data = JSON.parse(body) as { roomitemtypes?: { furnitype?: FurnitureNameEntry[] }; wallitemtypes?: { furnitype?: FurnitureNameEntry[] } };

        addJsonNames(data.roomitemtypes, floor);
        addJsonNames(data.wallitemtypes, wall);
    } else {
        addXmlNames(body, 'roomitemtypes', floor);
        addXmlNames(body, 'wallitemtypes', wall);
    }

    if (!floor.size && !wall.size) throw new Error('Furniture data contains no translated names');

    return { floor, wall };
};

/**
 * The translated name over the furnidata's own, with the language it is in (every name's while that
 * language's furnidata is loaded: `names` undefined, `language` set). Returns the same entry when
 * nothing about its name changes.
 */
export const withFurnitureName = (item: IFurnitureData, names: ReadonlyMap<string, string> | undefined, language: string | undefined): IFurnitureData => {
    const translatedName = names?.get(item.fullName);
    const nameLanguage = ((language !== undefined) && (!names || (translatedName !== undefined))) ? language : undefined;
    const localizedName = translatedName ?? item.originalName;

    if ((translatedName === item.translatedName) && (nameLanguage === item.nameLanguage) && (localizedName === item.localizedName)) return item;

    return { ...item, localizedName, translatedName, nameLanguage };
};

const TURKISH = 'tr';

/** Lower case, Turkish (`I` to `ı`, `İ` to `i`) for Turkish text. */
export const searchLowerCase = (text: string, language: string | undefined): string => ((language === TURKISH) ? text.toLocaleLowerCase(TURKISH) : text.toLowerCase());

/** For searches that keep a second, Turkish needle. */
export const isTurkishName = (language: string | undefined) => (language === TURKISH);
