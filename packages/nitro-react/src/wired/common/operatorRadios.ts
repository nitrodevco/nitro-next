/**
 * The operator radios several wired boxes build: the six-way comparison and the three-way
 * `operator.0` to `.2`.
 */

/** In the order Flash lists them. */
export const WIRED_COMPARISON_OPERATORS: readonly { id: number; label: string }[] = [
    { id: 2, label: '>' },
    { id: 5, label: '≥' },
    { id: 1, label: '=' },
    { id: 3, label: '≤' },
    { id: 0, label: '<' },
    { id: 4, label: '≠' },
];

export const WIRED_OPERATOR_OPTIONS: readonly { id: number; label: string }[] = [ 0, 1, 2 ].map(id => ({ id, label: `\${wiredfurni.params.operator.${id}}` }));
