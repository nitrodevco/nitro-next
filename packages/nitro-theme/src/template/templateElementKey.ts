/**
 * Not Flash's: the key naming a template element, as a patch's `element` or a binding's key does,
 * from its chain of elements. Used by the inspector (`inspectKey`) and `buildSkinMap`. No Pixi, so a
 * Node tool can use it.
 */
import { resolveTemplateNames } from './templateBindings';
import type { TemplateElement } from './templateData';

/**
 * `''` for the window itself (`chain[0]`), else the element's name if it finds it, else the nearest
 * named ancestor that does plus child indexes (`'panel/@2'`, `'@0/@1'`). `undefined` for a clone a
 * list's code made.
 */
export const templateElementKey = (chain: readonly TemplateElement[]): string | undefined => {
    const root = chain[0];
    const target = chain[chain.length - 1];
    const roots = [ root ];
    const finds = (key: string) => resolveTemplateNames(roots, [ key ]).targets.get(key) === target;

    if (target === root) return '';

    if (target.name && finds(target.name)) return target.name;

    // Index steps from `from` (a chain position) down to the target.
    const indexes = (from: number): string[] | undefined => {
        const steps: string[] = [];

        for (let at = from + 1; at < chain.length; at++) {
            const index = chain[at - 1].children.indexOf(chain[at]);

            if (index < 0) return undefined;

            steps.push(`@${index}`);
        }

        return steps;
    };

    for (let at = chain.length - 2; at >= 1; at--) {
        const name = chain[at].name;

        if (!name || resolveTemplateNames(roots, [ name ]).targets.get(name) !== chain[at]) continue;

        const steps = indexes(at);
        const key = steps && [ name, ...steps ].join('/');

        if (key && finds(key)) return key;
    }

    // From the window itself: a leading `@N` counts in its children.
    const steps = indexes(0);
    const key = steps?.join('/');

    return (key && finds(key)) ? key : undefined;
};
