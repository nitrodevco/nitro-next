/**
 * Plain, testable parsers for the furniture data the widgets read from a room object's model. The
 * formats are the server's.
 */
import { GetObjectDataForFlags, IRoomObject, MapDataType, RoomObjectVariableEnum } from '@nitrodevco/nitro-api';
import { PresentOpenedMessageType } from '@nitrodevco/nitro-packets';

export interface StickieData {
    /** Bare hex, no leading hash: the colour the note's paper is drawn in. */
    colorHex: string;
    text: string;
}

/**
 * A post-it's `furniture_itemdata`: the colour, a space, then the note. A never written note is just
 * the colour, and anything under six characters is not a post-it worth opening.
 */
export const parseStickieData = (itemData: string | undefined): StickieData | undefined => {
    if (!itemData || itemData.length < 6) return undefined;

    const spaceIndex = itemData.indexOf(' ');

    if (spaceIndex <= 0) return { colorHex: itemData, text: '' };

    return { colorHex: itemData.slice(0, spaceIndex), text: itemData.slice(spaceIndex + 1) };
};

export interface TrophyData {
    ownerName: string;
    date: string;
    message: string;
}

/**
 * Who won it, when and the engraving, tab separated. The engraving is everything after the second
 * tab, so its own tabs are not truncated.
 */
export const parseTrophyData = (furnitureData: string | undefined): TrophyData => {
    const [ ownerName = '', date = '', ...rest ] = (furnitureData ?? '').split('\t');

    return { ownerName, date, message: rest.join('\t') };
};

/**
 * Newer furni carry it in their `furniture_data` map under `internalLink`; older ones only have the
 * link the asset declared, which the logic copies onto the model. In that order.
 */
export const parseFurnitureLink = (
    mappedLink: string | undefined,
    modelLink: string | undefined,
): string | undefined => {
    if (mappedLink && mappedLink.length) return mappedLink;

    if (modelLink && modelLink.length) return modelLink;

    return undefined;
};

/** The same lookup against a live room object, for the callers that hold one. */
export const readFurnitureLink = (roomObject: IRoomObject): string | undefined => {
    const stuffData = GetObjectDataForFlags(roomObject.model.getValue<number>(RoomObjectVariableEnum.FurnitureDataFormat));

    stuffData.initializeFromRoomObjectModel(roomObject.model);

    return parseFurnitureLink(
        (stuffData instanceof MapDataType) ? stuffData.getValue('internalLink') : undefined,
        roomObject.model.getValue<string>(RoomObjectVariableEnum.FurnitureInternalLink),
    );
};

export interface PhotoData {
    /** Either a full URL or a name to hang off the stories image base. */
    url: string;
    creatorName: string;
    creatorId: number;
    /** Milliseconds since the epoch, as the photo was taken. */
    time: number;
    caption: string;
}

/**
 * A photo's JSON, from `furniture_data` or the extra data service, with keys in one-letter or
 * written-out spellings, both read. A photo that is only an id (`readPhotoExtraDataId`) has its data
 * on the extra data service.
 */
export const parsePhotoData = (furnitureData: string | undefined): PhotoData | undefined => {
    if (!furnitureData || !furnitureData.length) return undefined;

    let parsed: Record<string, unknown>;

    try {
        parsed = JSON.parse(furnitureData) as Record<string, unknown>;
    } catch {
        return undefined;
    }

    const read = (short: string, long: string): string => {
        const value = parsed[short] ?? parsed[long];

        // The server writes strings and numbers here; anything else is not a field we know.
        if (typeof value === 'string') return value;

        if (typeof value === 'number') return value.toString();

        return '';
    };

    const url = read('w', 'url');

    if (!url.length) return undefined;

    return {
        url,
        creatorName: read('n', 'creator_name'),
        creatorId: parseInt(read('s', 'creator_id'), 10) || 0,
        time: parseInt(read('t', 'time'), 10) || 0,
        caption: read('m', 'caption'),
    };
};

/**
 * The photo's extra data id when its data names one (a camera poster is only
 * `{"t":<ms>,"id":"<id>"}`); '' for data that is the photo itself, or no JSON.
 */
export const readPhotoExtraDataId = (furnitureData: string | undefined): string => {
    if (!furnitureData || !furnitureData.length) return '';

    try {
        const id = (JSON.parse(furnitureData) as Record<string, unknown>)?.id;

        return (typeof id === 'string') ? id : '';
    } catch {
        return '';
    }
};

/**
 * A stored name is hung off the base (selfies under their own folder, posters not); an absolute URL
 * is left alone.
 */
export const resolvePhotoUrl = (url: string, baseUrl: string, isPoster: boolean): string => {
    if (url.indexOf('http') === 0) return url;

    const folder = isPoster ? '' : 'postcards/selfie/';
    const name = (url.indexOf('.png') === -1) ? `${url}.png` : url;

    return `${baseUrl}${folder}${name}`;
};

/**
 * The server raises the pet package's naming dialog, so it has no `RoomObjectWidgetRequestEvent`;
 * this is its widget key.
 */
export const PET_PACKAGE_WIDGET = 'PET_PACKAGE';

/**
 * The opened gift card's widget key. The card outlives the gift, which leaves the room when opened,
 * so it is opened empty by the open button and filled by `PresentOpenedMessage`.
 */
export const PRESENT_OPENED_WIDGET = 'PRESENT_OPENED';

/** The sender of the opened gift, then what came out. */
export interface PresentOpenedData {
    /** Kept from the card whose open button was pressed. */
    senderName: string;
    senderFigure: string;
    trustedSender: boolean;
    /** Nothing until the server has answered the open. */
    contents?: PresentOpenedMessageType;
}

/**
 * The recolor window's widget key. The infostand's button opens it, not a furni, so it has no
 * `RoomObjectWidgetRequestEvent`.
 */
export const FURNITURE_RECOLOR_WIDGET = 'FURNITURE_RECOLOR';

/** The WIRED label settings window's widget key, opened by the infostand's `label_settings` button. */
export const FURNITURE_LABEL_SETTINGS_WIDGET = 'FURNITURE_LABEL_SETTINGS';

/** In the colour menu's order, Blue (the default) first. */
export const FURNITURE_LABEL_COLORS: readonly number[] = [ 4278912, 2651759, 4157508, 8416562, 8409402, 8404554, 6834048, 5592405 ];

/**
 * Kept between Apply and the server's answer: the colour sent, and a count that `FurniRecolorUpdate`
 * moves on when it confirms, so the window reads the colours again.
 */
export interface FurnitureRecolorData {
    pendingColor?: number;
    confirmed?: number;
}
