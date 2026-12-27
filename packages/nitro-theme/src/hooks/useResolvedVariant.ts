import { useCascadedVariant, VariantCascadeMap } from '../cascade';
import { themeCascadeOf } from '../utils/themeRegistry';

export interface ResolvedVariant {
    resolvedVariant: string;
    ownCascade: VariantCascadeMap | undefined;
}

/**
 * The variant resolution every theme component shares: the caller's `variant`, else what a parent
 * `VariantCascadeProvider` cascaded for its cascade key, else `defaultVariant` or `'0'`. Also
 * returns what that variant cascades to its children.
 */
export const useResolvedVariant = (cascadeKey: string, variant: string | undefined, defaultVariant: string | undefined): ResolvedVariant => {
    const cascadedVariant = useCascadedVariant(cascadeKey);
    const resolvedVariant = variant ?? cascadedVariant ?? defaultVariant ?? '0';
    const ownCascade = themeCascadeOf(cascadeKey, resolvedVariant);

    return { resolvedVariant, ownCascade };
};
