import { FurnitureTypeEnum, IFurnitureData, IProductData } from '../session';

/**
 * A product of a catalogue offer (`Product`), built for every product the offer carries. Furniture
 * (`s`, `i`) has `furnitureData`; an effect (`e`), badge (`b`), bot (`r`), club (`h`), chat style
 * (`chat_style`) or habbicon has none and is told apart by `productType`, `classId` and
 * `extraParam`.
 */
export interface IProduct {
    readonly productType: FurnitureTypeEnum;
    readonly classId: number;
    readonly extraParam: string;
    readonly productCount: number;
    readonly productData: IProductData | undefined;
    /** Only for a floor or wall item the furni data knows. */
    readonly furnitureData: IFurnitureData | undefined;
    readonly isUnique: boolean;
    readonly uniqueSize: number;
    readonly uniqueLeft: number;
}
