/**
 * A category with a global key is named by `${navigator.flatcategory.global.<key>}`; without one it
 * carries the server's name, which is not a key and is shown as it stands.
 */
import { IFlatCategory } from '@nitrodevco/nitro-packets';

export const flatCategoryName = (category: IFlatCategory, t: (key: string) => string) => (category.globalCategoryKey
    ? t(`navigator.flatcategory.global.${category.globalCategoryKey}`)
    : category.nodeName);
