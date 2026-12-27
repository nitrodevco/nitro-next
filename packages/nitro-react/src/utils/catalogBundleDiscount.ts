/**
 * The bundle discount arithmetic (`HabboCatalogUtils`), as pure functions of the ruleset from
 * `BundleDiscountRulesetMessage`.
 *
 * In this client revision the bundle price is price times quantity whatever the ruleset says, so a
 * flat price step never occurs. On screen the ruleset only changes the spinner's bonus items line
 * and its maximum (`maxPurchaseSize`).
 */
import { IBundleDiscountRuleset } from '@nitrodevco/nitro-api';

/** The flag is unread. */
export const calculateBundlePrice = (_bundlePurchaseAllowed: boolean, price: number, quantity: number): number => (price * quantity);

/** One per whole bundle bought. */
const getBasicBundleDiscountSize = (ruleset: IBundleDiscountRuleset | undefined, quantity: number): number => {
    if (!ruleset || (ruleset.bundleSize <= 0)) return 0;

    return Math.trunc(quantity / ruleset.bundleSize) * ruleset.bundleDiscountSize;
};

/** From `bonusThreshold` bundles up, one more per bundle, and one for a bundle a single item short. */
const getBonusBundleDiscountSize = (ruleset: IBundleDiscountRuleset | undefined, quantity: number): number => {
    if (!ruleset || (ruleset.bundleSize <= 0)) return 0;

    const bundles = Math.trunc(quantity / ruleset.bundleSize);

    let bonus = 0;

    if (bundles >= ruleset.bonusThreshold) {
        if ((quantity % ruleset.bundleSize) === (ruleset.bundleSize - 1)) bonus++;

        bonus += (bundles - ruleset.bonusThreshold);
    }

    return bonus;
};

/** One for every additional threshold the quantity reaches. */
const getThresholdBundleDiscountSize = (ruleset: IBundleDiscountRuleset | undefined, quantity: number): number => {
    if (!ruleset) return 0;

    let count = 0;

    for (const threshold of ruleset.additionalBonusDiscountThresholdQuantities) {
        if (quantity >= threshold) count++;
    }

    return count;
};

/** The free items `quantity` earns under the ruleset. */
export const getDiscountItemsCount = (ruleset: IBundleDiscountRuleset | undefined, quantity: number): number => (getBasicBundleDiscountSize(ruleset, quantity) + getBonusBundleDiscountSize(ruleset, quantity) + getThresholdBundleDiscountSize(ruleset, quantity));

export interface BundleDiscountFlatPriceSteps {
    /** The quantities whose next item costs nothing more; the spinner skips them. */
    readonly steps: number[];
    readonly highest: number;
}

/** Every quantity below 99 whose next one costs the same. */
export const resolveBundleDiscountFlatPriceSteps = (): BundleDiscountFlatPriceSteps => {
    const steps: number[] = [];

    let highest = 0;

    for (let quantity = 0; quantity < 99; quantity++) {
        if (calculateBundlePrice(true, 1, quantity) === calculateBundlePrice(true, 1, quantity + 1)) {
            steps.push(quantity);
            highest = quantity;
        }
    }

    return { steps, highest };
};
