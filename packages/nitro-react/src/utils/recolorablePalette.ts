import { MapDataType } from '@nitrodevco/nitro-api';

/** The catalogue page layout of the recolorable furni. */
export const RECOLORABLE_FURNITURE_LAYOUT = 'recolorable_furniture';

/**
 * The colours a recolorable furni class may take, from two external variables. Empty when the
 * palette is unset; an entry that is not six hex digits is left out.
 * - `recolorable_bc.palette_to_furni`: `palette=class1,class2;...`, the palette `default` for a
 *   class it does not name.
 * - `recolorable_bc.palette.<name>`: `RRGGBB,...`.
 */
export const getRecolorableColors = (configString: (key: string) => string, className: string): number[] => {
    let paletteName = 'default';

    for (const entry of configString('recolorable_bc.palette_to_furni').split(';')) {
        const pair = entry.split('=');

        if (pair.length !== 2) continue;

        if (pair[1].split(',').some(name => name.trim() === className)) paletteName = pair[0].trim();
    }

    return configString(`recolorable_bc.palette.${paletteName}`)
        .split(',')
        .map(color => color.trim())
        .filter(color => /^[0-9a-fA-F]{6}$/.test(color))
        .map(color => parseInt(color, 16));
};

/** `0xRRGGBB` as the `r,g,b` a recolorable is placed with. */
export const recolorableExtraParam = (color: number) => [ (color >> 16) & 0xff, (color >> 8) & 0xff, color & 0xff ].join(',');

/** The map a recolorable of that colour starts with. */
export const createRecolorableStuffData = (extraParam: string): MapDataType => {
    const [ r, g, b ] = extraParam.split(',');
    const stuffData = new MapDataType();

    stuffData.setData({ state: '0', r, g, b });

    return stuffData;
};
