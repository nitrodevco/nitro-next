/**
 * What one of the hub's product previewers shows: one of its windows made visible and given its
 * data, or all of them hidden. A previewer that lacks the window a result needs (the minting tab's
 * has no badge, pet, effect or unknown image) shows nothing for it, as in Flash.
 */

export type CollectiblePreview =
    | { kind: 'none' }
    | { kind: 'placeholder' }
    | { kind: 'unknown' }
    | { kind: 'furni'; classId: number; className: string; colorIndex: number; isWallItem: boolean; icon: boolean }
    | { kind: 'effect_icon'; effectId: number }
    /** The user's figure wearing the effect. */
    | { kind: 'effect'; figure: string; gender: string; effectId: number }
    | { kind: 'badge'; badgeCode: string }
    | { kind: 'pet'; figure: string }
    | { kind: 'avatar'; figure: string; gender: string }
    | { kind: 'chat_style_selector'; styleId: number }
    /** An empty bubble of the style, headed with `userName`. */
    | { kind: 'chat_style_bubble'; styleId: number; userName: string };

export const COLLECTIBLE_PREVIEW_NONE: CollectiblePreview = { kind: 'none' };
export const COLLECTIBLE_PREVIEW_PLACEHOLDER: CollectiblePreview = { kind: 'placeholder' };

/**
 * The product last previewed and how many times in a row. The controller and each `product_image`
 * widget keep their own.
 */
export interface CollectiblePreviewEasterEgg {
    productTypeId: number;
    itemTypeId: string;
    count: number;
}

export const COLLECTIBLE_PREVIEW_EASTER_EGG_INITIAL: CollectiblePreviewEasterEgg = { productTypeId: -1, itemTypeId: '', count: 0 };
