// Body filled by hand: the packet sync must not replace it.
/**
 * A condition's quantifier (`_-S1q`): 1, 2 and 3 pick the text keys `furni`, `users` and
 * `variables`; 0 means the condition has no quantifier.
 */
export enum QuantifierType {
    /** `_-i1W` */
    None = 0,
    /** `_-91B` */
    Furni = 1,
    /** `_-t1k` */
    Users = 2,
    /** `_-F2R` */
    Variables = 3,
}
