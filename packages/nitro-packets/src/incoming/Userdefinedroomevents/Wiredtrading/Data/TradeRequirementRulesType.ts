// Body filled by hand: the packet sync must not replace it.
/** `wiredtrading.trade.requirements.rules._-GD`; the packet tool calls this `WiredTradeInitiateEnum`. */
export enum TradeRequirementRulesType {
    /** `_-h1F`: the rule is met once. */
    Single = 0,
    /** `_-hx`: the rule has to be met `multiplier` times. */
    Multiplier = 1,
    /** `_-Jq`: the rule is applied as often as the offer covers it, up to `autoMultiplierMax` times. */
    AutoMultiplier = 2,
}
