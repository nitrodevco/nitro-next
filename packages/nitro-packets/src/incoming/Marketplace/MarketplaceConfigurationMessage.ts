// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * The last seven fields are the emerald (NFT) offers' settings, read together only when bytes remain
 * after the eleventh; else `false` and 0, as a server of an earlier revision leaves them. Habbo's
 * client uses them only while an emerald offer is being made.
 *
 * Not ported: emerald selling, so nothing reads them yet.
 */
export type MarketplaceConfigurationMessageType = {
    isEnabled: boolean;
    commission: number;
    tokenBatchPrice: number;
    tokenBatchSize: number;
    offerMaxPrice: number;
    offerMinPrice: number;
    expirationHours: number;
    averagePricePeriod: number;
    sellingFeePercentage: number;
    revenueLimit: number;
    halfTaxLimit: number;
    /** Emerald selling is on; an `nft_` item's sell button does nothing without it. */
    emeraldSellingEnabled: boolean;
    /** An emerald offer's price bounds. */
    emeraldOfferMinPrice: number;
    emeraldOfferMaxPrice: number;
    /** An emerald offer's lifetime, in minutes. */
    emeraldOfferLifetimeMinutes: number;
    /** Parsed, and never read by Habbo's client. */
    emeraldUnused: number;
    /** The emerald offers' selling fee and half-tax limit. */
    emeraldSellingFeePercentage: number;
    emeraldHalfTaxLimit: number;
};

export class MarketplaceConfigurationMessage implements IIncomingPacket<MarketplaceConfigurationMessageType> {
    public parse(wrapper: IMessageDataWrapper): MarketplaceConfigurationMessageType {
        const isEnabled = wrapper.readBoolean();
        const commission = wrapper.readInt();
        const tokenBatchPrice = wrapper.readInt();
        const tokenBatchSize = wrapper.readInt();
        const offerMinPrice = wrapper.readInt();
        const offerMaxPrice = wrapper.readInt();
        const expirationHours = wrapper.readInt();
        const averagePricePeriod = wrapper.readInt();
        const sellingFeePercentage = wrapper.readInt();
        const revenueLimit = wrapper.readInt();
        const halfTaxLimit = wrapper.readInt();
        let emeraldSellingEnabled = false;
        let emeraldOfferMinPrice = 0;
        let emeraldOfferMaxPrice = 0;
        let emeraldOfferLifetimeMinutes = 0;
        let emeraldUnused = 0;
        let emeraldSellingFeePercentage = 0;
        let emeraldHalfTaxLimit = 0;

        if (wrapper.bytesAvailable) {
            emeraldSellingEnabled = wrapper.readBoolean();
            emeraldOfferMinPrice = wrapper.readInt();
            emeraldOfferMaxPrice = wrapper.readInt();
            emeraldOfferLifetimeMinutes = wrapper.readInt();
            emeraldUnused = wrapper.readInt();
            emeraldSellingFeePercentage = wrapper.readInt();
            emeraldHalfTaxLimit = wrapper.readInt();
        }

        return {
            isEnabled,
            commission,
            tokenBatchPrice,
            tokenBatchSize,
            offerMaxPrice,
            offerMinPrice,
            expirationHours,
            averagePricePeriod,
            sellingFeePercentage,
            revenueLimit,
            halfTaxLimit,
            emeraldSellingEnabled,
            emeraldOfferMinPrice,
            emeraldOfferMaxPrice,
            emeraldOfferLifetimeMinutes,
            emeraldUnused,
            emeraldSellingFeePercentage,
            emeraldHalfTaxLimit,
        };
    }
}
