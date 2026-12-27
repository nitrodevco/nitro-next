/**
 * The room ad being bought (`RoomAdPurchaseData`) and the last `RoomAdPurchaseInfoEvent` the room
 * ads page asked for.
 *
 * The room ads widget fills the data as the user types and picks, and a purchase of the offer it
 * names is sent as `PurchaseRoomAdMessageComposer`. Every write goes through
 * `updateRoomAdPurchaseData`, which creates the data when there is none. `getRoomAdsPurchaseInfo`
 * clears `roomAdPurchaseInfo` before asking, so the widget only acts on the answer to its own
 * request. `resetCatalog` leaves both alone, as Flash's reset does.
 *
 * The extension fields (`extended`, `extendedFlatId`, `roomName`, `expirationTime`) are filled only
 * when the room event card's extend link opens the catalogue with a `roomAdExtension` window param.
 */
import type { IRoomEntryData } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

export interface CatalogRoomAdPurchaseData {
    readonly name: string | undefined;
    readonly description: string;
    readonly flatId: number;
    readonly offerId: number;
    readonly extended: boolean;
    readonly extendedFlatId: number;
    readonly roomName: string | undefined;
    readonly expirationTime: Date | undefined;
    readonly categoryId: number;
}

/** The AS3 defaults. */
export const CATALOG_ROOM_AD_PURCHASE_DATA_DEFAULTS: CatalogRoomAdPurchaseData = {
    name: undefined,
    description: '',
    flatId: 0,
    offerId: 0,
    extended: false,
    extendedFlatId: 0,
    roomName: undefined,
    expirationTime: undefined,
    categoryId: -1,
};

/** What extending a room ad is given, and the room it is in. */
export interface CatalogRoomAdExtension {
    readonly name: string;
    readonly description: string;
    readonly roomName: string;
    readonly expirationTime: Date;
    readonly categoryId: number;
    readonly flatId: number;
}

/** Whether the user is VIP, and the rooms they may advertise. */
export interface CatalogRoomAdPurchaseInfo {
    readonly isVip: boolean;
    readonly rooms: readonly IRoomEntryData[];
}

type State = {
    roomAdPurchaseData: CatalogRoomAdPurchaseData | undefined;
    roomAdPurchaseInfo: CatalogRoomAdPurchaseInfo | undefined;
};

type Actions = {
    setRoomAdPurchaseData: (roomAdPurchaseData: CatalogRoomAdPurchaseData | undefined) => void;
    /** Creates the purchase data first when there is none. */
    updateRoomAdPurchaseData: (fields: Partial<CatalogRoomAdPurchaseData>) => void;
    /** Everything but the offer id and the expiration time goes back to its default. */
    clearRoomAdPurchaseData: () => void;
    setRoomAdPurchaseInfo: (roomAdPurchaseInfo: CatalogRoomAdPurchaseInfo | undefined) => void;
};

export const CatalogRoomAdSliceInitialState: State = {
    roomAdPurchaseData: undefined,
    roomAdPurchaseInfo: undefined,
};

export type CatalogRoomAdSlice = State & Actions;

export const createCatalogRoomAdSlice: StateCreator<CatalogRoomAdSlice, [], [], CatalogRoomAdSlice> = set => ({
    ...CatalogRoomAdSliceInitialState,
    setRoomAdPurchaseData: roomAdPurchaseData => set({ roomAdPurchaseData }),
    updateRoomAdPurchaseData: fields => set(x => ({ roomAdPurchaseData: { ...(x.roomAdPurchaseData ?? CATALOG_ROOM_AD_PURCHASE_DATA_DEFAULTS), ...fields } })),
    clearRoomAdPurchaseData: () => set((x) => {
        if (!x.roomAdPurchaseData) return x;

        return {
            roomAdPurchaseData: {
                ...x.roomAdPurchaseData,
                name: undefined,
                description: '',
                flatId: 0,
                extended: false,
                roomName: undefined,
                extendedFlatId: -1,
                categoryId: -1,
            },
        };
    }),
    setRoomAdPurchaseInfo: roomAdPurchaseInfo => set({ roomAdPurchaseInfo }),
});
