/**
 * One collectible a user wears - an entry of the block Habbo's build 116 reads with `Ere`
 * (`UsersMessageParser`, `UserChangeMessageParser`).
 */
export interface IAvatarCollectible {
    /** The figure set worn, which a `figure_purchasable_set` furni names in its custom params. */
    figureSetId: number;
    /** The copy's number in its series; the infostand lists an entry only when it is above zero. */
    serialNumber: number;
    /** How many copies the series has; shown after the serial when above zero. */
    seriesSize: number;
}

/** What a user wears that is a collectible - build 116's `UserData.collectibles`. */
export interface IAvatarCollectibles {
    /** The id of the NFT avatar worn, empty for none. */
    nftAvatarId: string;
    items: IAvatarCollectible[];
}
