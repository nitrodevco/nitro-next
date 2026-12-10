/**
 * Build 136's furni names in the language `:lang` activated: the class names a furnidata file names
 * otherwise (`_unmatched/aOr`, with `Mbt` for a JSON file and `Wbt` for an XML one), the furnidata
 * entry such a name is laid over (`FurnitureData.localizedName`, `_product`, `localizedName2`,
 * `obf_ai2`), and the case a search folds such a name to (`StringUtil._searchEntries`).
 */
import { IFurnitureData } from '@nitrodevco/nitro-api';

/** `aOr`'s result: the floor and wall items' names by their furnidata class name (`fullName`, colour index and all). */
export interface FurnitureNames {
    readonly floor: ReadonlyMap<string, string>;
    readonly wall: ReadonlyMap<string, string>;
}

/** `Abt` (`addName`): a name is kept only when it is not empty once trimmed and is not the class name itself. */
const addName = (names: Map<string, string>, className: string | undefined, name: string | undefined) => {
    const trimmed = name?.trim();

    if (className && trimmed && (trimmed !== className)) names.set(className, trimmed);
};

interface FurnitureNameEntry {
    classname?: string;
    name?: string;
}

/** `Mbt`: a JSON furnidata section's `furnitype`, an array or one entry. */
const addJsonNames = (section: { furnitype?: FurnitureNameEntry | FurnitureNameEntry[] } | undefined, names: Map<string, string>) => {
    const types = section?.furnitype;

    for (const type of (Array.isArray(types) ? types : ((types == null) ? [] : [ types ]))) addName(names, type.classname, type.name);
};

const XML_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'' };

/** An XML text or attribute value with its entity and character references read and a CDATA section unwrapped. */
const decodeXml = (value: string) => value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (entity, reference: string) => {
        if (reference[0] !== '#') return XML_ENTITIES[reference.toLowerCase()] ?? entity;

        const code = (reference[1].toLowerCase() === 'x') ? parseInt(reference.slice(2), 16) : parseInt(reference.slice(1), 10);

        return Number.isFinite(code) ? String.fromCodePoint(code) : entity;
    });

/** `Wbt`: every `furnitype` of every `<section>` element - its `classname` attribute and its `name` child. */
const addXmlNames = (xml: string, section: string, names: Map<string, string>) => {
    for (const [ , body ] of xml.matchAll(new RegExp(`<${section}\\b[^>]*>([\\s\\S]*?)</${section}>`, 'g'))) {
        for (const [ , attributes, content ] of body.matchAll(/<furnitype\b([^>]*?)(?:\/>|>([\s\S]*?)<\/furnitype>)/g)) {
            const className = /\bclassname\s*=\s*(?:"([^"]*)"|'([^']*)')/.exec(attributes);
            const name = /<name\b[^>]*>([\s\S]*?)<\/name>/.exec(content ?? '');

            addName(names, className ? decodeXml(className[1] ?? className[2]) : undefined, name ? decodeXml(name[1]) : undefined);
        }
    }
};

/**
 * `aOr`: the names a furnidata file gives, from its text trimmed - JSON when it starts with `{`,
 * XML otherwise. Throws when the file names no class otherwise than as its class name.
 */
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
 * `FurnitureData.localizedName` and `obf_ai2` with the names `:lang` loaded: the class's translated
 * name over the furnidata's own, and the language the name is in - the translated name's, or every
 * name's while the language's furnidata is the one loaded (`names` undefined, `language` set).
 * The same entry back when nothing about its name changes.
 */
export const withFurnitureName = (item: IFurnitureData, names: ReadonlyMap<string, string> | undefined, language: string | undefined): IFurnitureData => {
    const translatedName = names?.get(item.fullName);
    const nameLanguage = ((language !== undefined) && (!names || (translatedName !== undefined))) ? language : undefined;
    const localizedName = translatedName ?? item.originalName;

    if ((translatedName === item.translatedName) && (nameLanguage === item.nameLanguage) && (localizedName === item.localizedName)) return item;

    return { ...item, localizedName, translatedName, nameLanguage };
};

/** The language Turkish case applies to. */
const TURKISH = 'tr';

/** `StringUtil._searchEntries`: a text in lower case - Turkish lower case (`I` to `ı`, `İ` to `i`) for a text in Turkish. */
export const searchLowerCase = (text: string, language: string | undefined): string => ((language === TURKISH) ? text.toLocaleLowerCase(TURKISH) : text.toLowerCase());

/** Whether a name in `language` is searched in Turkish case, as the searches that keep a second, Turkish needle ask. */
export const isTurkishName = (language: string | undefined) => (language === TURKISH);
