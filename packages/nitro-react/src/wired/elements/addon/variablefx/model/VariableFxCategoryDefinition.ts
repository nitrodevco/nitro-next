/** One Variable FX category: its id, the category name the runtime config carries, and its styles. */
import type { VariableFxStyleDefinition } from './VariableFxStyleDefinition';

export interface VariableFxCategoryDefinition {
    id: number;
    runtimeCategory: string;
    styles: VariableFxStyleDefinition[];
}

/** The style with that id, or the category's first. */
export const getVariableFxCategoryStyle = (category: VariableFxCategoryDefinition, styleId: number): VariableFxStyleDefinition =>
    category.styles.find(style => style.id === styleId) ?? category.styles[0];
