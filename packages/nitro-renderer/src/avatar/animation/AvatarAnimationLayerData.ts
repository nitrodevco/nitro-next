import { AvatarBodyPartType, AvatarFigurePartType, IActionDefinition, IActiveActionData, IAnimationLayerData, IAssetAnimationFramePart } from '@nitrodevco/nitro-api';

import { ActiveActionData } from '../actions';

/**
 * A frame part as build 128's `AnimationLayerData` reads it. Its `frameSource` attribute is not in
 * nitro-api's `IAssetAnimationFramePart` yet, and Nitro Studio's effect conversion does not carry it.
 */
type AvatarAnimationFramePart = IAssetAnimationFramePart & { frameSource?: string };

/** Port of Flash `AnimationLayerData` (the avatar's, not the room's). */
export class AvatarAnimationLayerData implements IAnimationLayerData {
    public static BODYPART: string = 'bodypart';
    public static FX: string = 'fx';

    private _id: AvatarBodyPartType | string;
    private _action: IActiveActionData;
    private _animationFrame: number;
    /** Build 128's `frameSource="counter"`: the layer keeps the counter's frame instead of its own `frame`. */
    private _frameFromCounter: boolean;
    private _dx: number;
    private _dy: number;
    private _dz: number;
    private _directionOffset: number;
    private _type: string;
    private _base: string;
    private _items: Map<AvatarFigurePartType, string>;

    constructor(part: AvatarAnimationFramePart, type: string, definition: IActionDefinition | undefined) {
        this._id = part.id;
        this._animationFrame = part.frame ?? 0;
        this._frameFromCounter = (part.frameSource === 'counter');
        this._dx = part.dx ?? 0;
        this._dy = part.dy ?? 0;
        this._dz = part.dz ?? 0;
        this._directionOffset = part.dd ?? 0;
        this._type = type;
        // Flash keeps `base` as the raw string: it becomes the layer action's parameter and an item's part id
        this._base = part.base ?? '';
        this._items = new Map();

        if (part.items) {
            for (const item of part.items) {
                if (!item || !item.id) continue;

                this._items.set(item.id, item.base ?? '');
            }
        }

        if (definition) {
            this._action = new ActiveActionData(definition.state, this._base);
            this._action.definition = definition;
        }
    }

    public get id(): AvatarBodyPartType | string {
        return this._id;
    }

    public get animationFrame(): number {
        return this._animationFrame;
    }

    public get frameFromCounter(): boolean {
        return this._frameFromCounter;
    }

    public get dx(): number {
        return this._dx;
    }

    public get dy(): number {
        return this._dy;
    }

    public get dz(): number {
        return this._dz;
    }

    public get dd(): number {
        return this._directionOffset;
    }

    public get type(): string {
        return this._type;
    }

    public get base(): string {
        return this._base;
    }

    public get action(): IActiveActionData {
        return this._action;
    }

    public get items(): Map<AvatarFigurePartType, string> {
        return this._items;
    }
}
