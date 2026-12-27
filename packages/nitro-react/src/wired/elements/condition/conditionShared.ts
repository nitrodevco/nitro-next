/** What several condition elements share: the source types a merged section's own picker offers. */
import type { WiredElementContext, WiredElementDefinition } from '../../WiredElement';
import { getMergedSourceOptions } from '../../WiredInputSources';

/** What a condition element's own type picker offers. */
export const conditionMergedSourceOptions = <F>(definition: WiredElementDefinition<F>, form: F, id: number, ctx: WiredElementContext): number[] =>
    getMergedSourceOptions(definition, form, id, ctx);
