/**
 * The camera's prices (999 until the server's answer) and the state of the photo lab and the
 * purchase dialog.
 */
import { createStore } from 'zustand';

import type { RenderRoomMessageSource } from '#base/utils';

export type PhotoPurchaseState = 'loading_image' | 'image_loaded' | 'waiting_purchase_to_complete' | 'waiting_publish_to_complete' | 'rendering_failed';

export interface CameraPhoto {
    image: HTMLCanvasElement;
    /** The render data collected when the shutter went. */
    render: Omit<RenderRoomMessageSource, 'effects' | 'zoom'> | undefined;
}

export interface PhotoPurchase {
    state: PhotoPurchaseState;
    /** `stories.image_url_base` + `CameraStorageUrlMessage.url`, once the server rendered it. */
    imageUrl: string | undefined;
    /** `status_info`'s text key ('' for none). */
    status: string;
    purchaseCount: number;
    /** A publish went through or is waiting; the button stays off. */
    publishLocked: boolean;
    published: boolean;
    publishedId: string;
}

type State = {
    creditPrice: number;
    ducketPrice: number;
    publishDucketPrice: number;
    /** The photo the lab is editing (`editPhoto`); undefined while it is not open. */
    labPhoto: CameraPhoto | undefined;
    /** False while the lab is hidden behind the purchase dialog. */
    labVisible: boolean;
    purchase: PhotoPurchase | undefined;
};

type Actions = {
    setPrices: (creditPrice: number, ducketPrice: number, publishDucketPrice: number) => void;
    openPhotoLab: (photo: CameraPhoto) => void;
    closePhotoLab: () => void;
    /** The dialog up, the lab hidden behind it. */
    openPhotoPurchase: (purchase: PhotoPurchase) => void;
    /** Merges into the open dialog's state; a no-op when none is open. */
    updatePhotoPurchase: (update: Partial<PhotoPurchase>) => void;
};

const initialState: State = {
    creditPrice: 999,
    ducketPrice: 999,
    publishDucketPrice: 999,
    labPhoto: undefined,
    labVisible: false,
    purchase: undefined,
};

export type CameraStore = State & Actions;

export const createCameraStore = () => createStore<CameraStore>()(set => ({
    ...initialState,
    setPrices: (creditPrice, ducketPrice, publishDucketPrice) => set({ creditPrice, ducketPrice, publishDucketPrice }),
    openPhotoLab: labPhoto => set({ labPhoto, labVisible: true, purchase: undefined }),
    closePhotoLab: () => set({ labPhoto: undefined, labVisible: false, purchase: undefined }),
    openPhotoPurchase: purchase => set({ labVisible: false, purchase }),
    updatePhotoPurchase: update => set(x => (x.purchase ? { purchase: { ...x.purchase, ...update } } : x)),
}));

export const cameraStore = createCameraStore();
