/**
 * Choosing a furni type, with the section around it (`ItemTypeSelectionPreset`,
 * `ItemTypeSelectionSection`): the selection's furni code, a search field and a table of the furni.
 * The chosen item's icon floats at the header's right.
 *
 * - The code is the type's full class name, or `poster*<id>` for a legacy poster; a type the furni
 *   data does not know shows no code.
 * - The search applies from two characters on: rows whose name, original name or code contains every
 *   word of the text, split at each space as Habbo's JavaScript client does (the AS3 tested the
 *   whole text for each word). A name in Turkish is lower-cased and matched in Turkish case.
 * - The table has every floor type with a class name, every wall type but `poster`, and one row per
 *   poster id of `POSTER_IDS` when the hotel has the poster type, sorted by name. A poster's name is
 *   the active language's, else the boot's, else its key; the rows follow the furni names and the
 *   language as they change.
 *
 * The selection is the caller's.
 */
import type { IChestItemType, IFurnitureData } from '@nitrodevco/nitro-api';
import { useState } from 'react';

import { useRawTranslation, useSystemStore, useTranslation } from '#base/context/system';
import { useWiredChestItemIconUrl } from '#base/hooks';
import { Border, Box, ThemeImage } from '#base/theme';
import { getFurnitureData, isTurkishName, searchLowerCase } from '#base/utils';
import { TableCell, TableColumn, TableView } from '#base/views/shared/table/TableView';
import { WiredFloatVertically } from '#base/views/wired-setup/kit/WiredFloatVertically';
import { WiredNamedTextInput } from '#base/views/wired-setup/kit/WiredNamedTextInput';
import { WiredSection } from '#base/views/wired-setup/kit/WiredSection';
import { WiredSimpleList } from '#base/views/wired-setup/kit/WiredSimpleList';
import { WiredText } from '#base/views/wired-setup/kit/WiredText';

/** `ItemTypeSelectionPreset.POSTER_IDS`. */
const POSTER_IDS = [ 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 83, 500, 501, 502, 503, 504, 505, 506, 507, 508, 509, 510, 511, 512, 513, 514, 515, 516, 517, 518, 520, 521, 522, 523, 1000, 1001, 1002, 1003, 1004, 1005, 1006, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008 ];
const POSTER_CLASS_NAME = 'poster';
const TABLE_HEIGHT = 234;
const MIN_SEARCH_LENGTH = 2;

interface ItemTypeRow {
    type: IChestItemType;
    localizedName: string;
    /** The code shown in the code field. */
    code: string;
    /** The name in lower case, in its own language, for the search. */
    lowerName: string;
    /** The furni's original name in lower case. */
    lowerOriginalName: string;
    /** The language the name is in. */
    nameLanguage: string | undefined;
}

/** A poster's name and the language it is in. */
type PosterName = { name: string; language?: string };

/** `identifier`. */
const rowId = (row: ItemTypeRow) => `${row.type.isWallItem ? '1-' : '0-'}${row.code}`;

/** The name is matched by the Turkish needle when it is Turkish, else by the plain one. */
const matches = (row: ItemTypeRow, text: string, turkishText: string) => row.lowerName.includes(isTurkishName(row.nameLanguage) ? turkishText : text) || row.lowerOriginalName.includes(text) || row.code.includes(text);

const createAllFurnis = (floorItems: Record<number, IFurnitureData>, wallItems: Record<number, IFurnitureData>, getPosterName: (posterId: number) => PosterName): ItemTypeRow[] => {
    const rows: ItemTypeRow[] = [];
    const add = (type: IChestItemType, localizedName: string, code: string, originalName: string, nameLanguage: string | undefined) => rows.push({ type, localizedName, code, lowerName: searchLowerCase(localizedName, nameLanguage), lowerOriginalName: originalName.toLowerCase(), nameLanguage });

    for (const item of Object.values(floorItems)) {
        if (item.fullName === '') continue;

        add({ isWallItem: false, typeId: item.id, legacyPosterId: '' }, item.localizedName || item.fullName, item.fullName, item.originalName, item.nameLanguage);
    }

    let posterTypeId = -1;

    for (const item of Object.values(wallItems)) {
        if (item.className === POSTER_CLASS_NAME) {
            posterTypeId = item.id;

            continue;
        }

        add({ isWallItem: true, typeId: item.id, legacyPosterId: '' }, item.localizedName || item.fullName, item.fullName, item.originalName, item.nameLanguage);
    }

    if (posterTypeId !== -1) {
        for (const posterId of POSTER_IDS) {
            const { name, language } = getPosterName(posterId);

            add({ isWallItem: true, typeId: posterTypeId, legacyPosterId: String(posterId) }, name, `poster*${posterId}`, '', language);
        }
    }

    return rows.sort((a, b) => a.localizedName.localeCompare(b.localizedName));
};

/** The code written into the code field; empty for a type the furni data does not know. */
const getWiredItemTypeCode = (type: IChestItemType | undefined, floorItems: Record<number, IFurnitureData>, wallItems: Record<number, IFurnitureData>): string => {
    if (!type) return '';

    const furniData = getFurnitureData({ floorItems, wallItems }, type.typeId, type.isWallItem);

    if (!furniData) return '';

    if (type.isWallItem && (furniData.className === POSTER_CLASS_NAME)) return `poster*${type.legacyPosterId}`;

    return furniData.fullName;
};

export interface WiredItemTypeSelectionProps {
    selected: IChestItemType | undefined;
    onSelect: (type: IChestItemType) => void;
    /** Change it when the window reopens, to empty the search and scroll back up. */
    resetKey?: unknown;
}

export const WiredItemTypeSelection = ({ selected, onSelect, resetKey }: WiredItemTypeSelectionProps) => {
    const t = useTranslation();
    const { raw, boot, languageOf } = useRawTranslation();
    const floorItems = useSystemStore(x => x.floorItems);
    const wallItems = useSystemStore(x => x.wallItems);
    const [ search, setSearch ] = useState('');
    const [ searchFor, setSearchFor ] = useState(resetKey);

    if (searchFor !== resetKey) {
        setSearchFor(resetKey);
        setSearch('');
    }

    /** The active language's poster name, else the boot's, else its key. */
    const getPosterName = (posterId: number): PosterName => {
        const key = `poster_${posterId}_name`;
        const name = raw(key, '');

        return name ? { name, language: languageOf(key) } : { name: boot(key, key) };
    };

    const allFurnis = createAllFurnis(floorItems, wallItems, getPosterName);
    // The words of the search and their Turkish-case twins.
    const terms = search.toLowerCase().split(' ');
    const turkishTerms = searchLowerCase(search, 'tr').split(' ');
    const rows = (search.length < MIN_SEARCH_LENGTH) ? allFurnis : allFurnis.filter(row => terms.every((term, index) => matches(row, term, turkishTerms[index] ?? term)));
    const selectedCode = getWiredItemTypeCode(selected, floorItems, wallItems);

    const columns: TableColumn[] = [
        { id: 'furni_name', title: t('wiredcontracts.element.itemtype.col.furni_name'), widthFactor: 0.5, alignment: 'left' },
        { id: 'furni_code', title: t('wiredcontracts.element.itemtype.col.furni_code'), widthFactor: 0.3, alignment: 'left' },
        { id: 'furni_type', title: t('wiredcontracts.element.itemtype.col.furni_type'), widthFactor: 0.2, alignment: 'left' },
    ];

    const getCell = (row: ItemTypeRow, columnId: string): TableCell => {
        switch (columnId) {
            case 'furni_name': return { text: row.localizedName, inspectable: true };
            case 'furni_code': return { text: row.code, inspectable: true };
            default: return { text: t(row.type.isWallItem ? 'inventory.filter.placement.wall' : 'inventory.filter.placement.floor') };
        }
    };

    return (
        <WiredSimpleList>
            <WiredNamedTextInput
                name="${wiredcontracts.element.itemtype.furni_code}"
                value={selectedCode}
                onChange={() => undefined}
                placeholder="${wiredcontracts.element.itemtype.furni_code.placeholder}"
                width={150}
                editable={false}
            />
            <WiredNamedTextInput
                name="${wiredcontracts.element.itemtype.search}"
                value={search}
                onChange={setSearch}
                maxCharacters={220}
                width={150}
            />
            <Box layout={{ height: TABLE_HEIGHT, flexShrink: 0, alignSelf: 'stretch' }}>
                <TableView
                    columns={columns}
                    rows={rows}
                    getRowId={rowId}
                    getCell={getCell}
                    scrollResetKey={resetKey}
                    onRowClicked={row => onSelect(row.type)}
                />
            </Box>
            <WiredText
                text={t('wiredcontracts.element.show_count', '', { amount: String(rows.length) })}
                halfBlend
            />
        </WiredSimpleList>
    );
};

/** A 42x42 `#dadada` border with the item's icon. */
export const WiredChestItemIconPreviewer = ({ item }: { item: IChestItemType | undefined }) => {
    const iconUrl = useWiredChestItemIconUrl(item);

    return (
        <Border
            variant="3"
            tintColor="#dadada"
            layout={{ width: 42, height: 42, flexShrink: 0, alignItems: 'center', justifyContent: 'center' }}
        >
            {(iconUrl !== '') && <ThemeImage src={iconUrl} />}
        </Border>
    );
};

export interface WiredItemTypeSelectionSectionProps extends WiredItemTypeSelectionProps {
    disabled?: boolean;
}

export const WiredItemTypeSelectionSection = ({ selected, onSelect, resetKey, disabled }: WiredItemTypeSelectionSectionProps) => (
    <WiredSection
        title="${wiredcontracts.element.itemtype.selection}"
        disabled={disabled}
        headerOptions={(
            <WiredFloatVertically staticWidth={42}>
                <WiredChestItemIconPreviewer item={selected} />
            </WiredFloatVertically>
        )}
    >
        <WiredItemTypeSelection
            selected={selected}
            onSelect={onSelect}
            resetKey={resetKey}
        />
    </WiredSection>
);
