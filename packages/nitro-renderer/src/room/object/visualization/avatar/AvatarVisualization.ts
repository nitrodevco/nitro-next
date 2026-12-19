import {
    AlphaTolerance,
    AvatarGuideStatus,
    AvatarSetType,
    type IAdvancedMap,
    type IAvatarEffectListener,
    type IAvatarImage,
    type IAvatarImageListener,
    type IGraphicAsset,
    type IObjectVisualizationData,
    type IRoomGeometry,
    IRoomObject,
    IRoomObjectModel,
    type IRoomObjectSprite,
    IVariableFxStatusModelData,
    RoomObjectSpriteData,
    RoomObjectSpriteTypeEnum,
    RoomObjectVariableEnum,
} from '@nitrodevco/nitro-api';
import { AdvancedMap, AvatarActionStateType, AvatarActionStateTypeUtilities, AvatarGenderType, RoomGeometryScaleType } from '@nitrodevco/nitro-api';
import { ColorMatrixFilter, Filter, Rectangle, Texture } from 'pixi.js';

import { GetAssetManager } from '#renderer/assets';
import { createFlashGlowFilter, GetTickerTime } from '#renderer/utils';

import { FurnitureHighlightComposite } from '../furniture/FurnitureHighlightComposite';
import { FurnitureHighlightFilters } from '../furniture/FurnitureHighlightFilters';
import { RoomObjectSprite } from '../RoomObjectSprite';
import { RoomObjectSpriteVisualization } from '../RoomObjectSpriteVisualization';
import { IVariableFxVisualizationHost, IVariableFxVisualizationRoomData } from '../variablefx/IVariableFxVisualizationRoomData';
import { VariableFxStatusReconciler } from '../variablefx/VariableFxStatusReconciler';
import { ExpressionAdditionFactory, FloatingIdleZAddition, GameClickTargetAddition, GuideStatusBubbleAddition, HabbiconBubble, IAvatarAddition, MutedBubbleAddition, NumberBubbleAddition, StackedAdditions, TypingBubbleAddition } from './additions';
import { AvatarVisualizationData } from './AvatarVisualizationData';

/**
 * Draws a room avatar: the avatar image, its shadow and its additions (bubbles, expressions, the
 * Variable FX stack). Ports `AvatarVisualization`.
 */
export class AvatarVisualization
    extends RoomObjectSpriteVisualization
    implements IAvatarImageListener, IAvatarEffectListener, IVariableFxVisualizationHost {
    // The static constants of Flash `AvatarVisualization`, under Flash's names (checked by
    // `scripts/drift/constants.py`). Flash's obfuscated `§_-A1O§` is `SPRITE_INDEX_SHADOW`.
    private static AVATAR_SPRITE_TAG: string = 'avatar';
    private static AVATAR_SPRITE_DEFAULT_DEPTH: number = -0.01;
    private static AVATAR_OWN_DEPTH_ADJUST: number = 0.001;
    private static AVATAR_SPRITE_LAYING_DEPTH: number = -0.409;
    private static BASE_Y_SCALE: number = 1000;
    public static readonly ANIMATION_FRAME_UPDATE_INTERVAL: number = 2;
    private static SNOWBOARDING_EFFECT: number = 97;
    private static FREEZE_EFFECT: number = 218;
    /** How many effect avatar images `getAvatarImage` keeps before disposing the oldest. */
    private static MAX_AVATARS_WITH_EFFECT: number = 3;
    private static SPRITE_INDEX_AVATAR: number = 0;
    private static SPRITE_INDEX_SHADOW: number = 1;
    private static INITIAL_RESERVED_SPRITES: number = 2;
    private static ADDITION_ID_IDLE_BUBBLE: number = 1;
    private static ADDITION_ID_TYPING_BUBBLE: number = 2;
    private static ADDITION_ID_EXPRESSION: number = 3;
    private static ADDITION_ID_NUMBER_BUBBLE: number = 4;
    private static ADDITION_ID_GAME_CLICK_TARGET: number = 5;
    private static ADDITION_ID_MUTED_BUBBLE: number = 6;
    private static ADDITION_ID_GUIDE_STATUS_BUBBLE: number = 7;
    /** The `HabbiconBubble` put into the stacked additions while `figure_habbicon` is set (`StackedAdditions.LAYER_HABBICON`). */
    private static ADDITION_ID_HABBICON_BUBBLE: number = 8;
    private static ADDITION_ID_STACKED_ADDITIONS: number = 9;
    public static readonly DEFAULT_CANVAS_OFFSETS: number[] = [ 0, 0, 0 ];
    /** Flash's literal `6710886`: the grey a blocked avatar's placeholder is tinted. */
    private static BLOCKED_AVATAR_COLOR: number = 0x666666;

    /** Flash `GlowFilter(0xFFFFFF, 1, 6, 6)` around a highlighted avatar. */
    private static HIGHLIGHT_FILTERS: Filter[] | undefined = undefined;
    /**
     * Flash `VARIABLE_HOLDER_FILTER`: the tint and inner glow the wired menu puts on the avatars
     * that hold a variable. Pixi's colour matrix takes its offsets in 0-1 where Flash's are 0-255.
     */
    private static VARIABLE_HOLDER_FILTERS: Filter[] | undefined = undefined;

    protected _data: AvatarVisualizationData | undefined = undefined;

    private _avatarImage: IAvatarImage | undefined = undefined;
    private _cachedAvatars: IAdvancedMap<string, IAvatarImage> = new AdvancedMap();
    private _cachedAvatarEffects: IAdvancedMap<string, IAvatarImage> = new AdvancedMap();
    private _shadow: IGraphicAsset | undefined = undefined;
    private _lastUpdate: number = -1000;
    private _disposed: boolean = false;

    private _figure: string | undefined = undefined;
    private _gender: AvatarGenderType = AvatarGenderType.Male;
    private _direction: number = -1;
    private _headDirection: number = -1;
    /** `figure_habbicon_spin_offset`: the spinning duck's turn, added to the body's and the head's angle. */
    private _habbiconSpinOffset: number = 0;
    private _posture: AvatarActionStateType = AvatarActionStateType.Stand;
    private _postureParameter: number = 0;
    private _canStandUp: boolean = false;
    private _postureOffset: number = 0;
    private _verticalOffset: number = 0;
    private _angle: number = -1;
    private _headAngle: number = -1;
    /** Build 140's `obf_12U2` and `unk_30b7a9`: both angles before a habbicon's spin is added, for `figureBounds`. */
    private _restAngle: number = 0;
    private _restHeadAngle: number = 0;
    private _talk: boolean = false;
    private _expression: number = 0;
    private _sleep: boolean = false;
    private _blink: boolean = false;
    private _gesture: number = 0;
    private _sign: number = -1;
    private _highlightEnabled: boolean = false;
    private _highlight: boolean = false;
    private _highlightVariableHolder: boolean = false;
    private _blocked: boolean = false;
    private _alphaMultiplier: number = 1;
    /** WIRED Set Visibility: 1 - `furniture_wired_transparency` / 100 (Flash `§_-S1H§`). */
    private _wiredAlpha: number = 1;
    /** WIRED Set Visibility's "allow clicks to pass through" (`furniture_wired_click_through`). */
    private _skipMouseHandling: boolean = false;
    private _dance: number = 0;
    private _effect: number = 0;
    private _carryObject: number = 0;
    private _useObject: number = 0;
    private _ownUser: boolean = false;

    private _forceUpdate: boolean = false;
    private _isLaying: boolean = false;
    private _layInside: boolean = false;
    private _isAnimating: boolean = false;
    private _extraSpritesStartIndex: number = 2;

    /** WIRED Set Highlight (Flash `updateWiredHighlight`), as in `FurnitureVisualization`. */
    private _wiredHighlightType: number = 0;
    private _wiredHighlightStrength: number = 0;
    private _wiredHighlightColor: number = 0xFFFFFF;
    private _wiredHighlightFilters: Filter[] | undefined = undefined;
    private _wiredHighlightFilterCache: Map<number, Filter[] | undefined> = new Map();
    private _wiredHighlightComposite: FurnitureHighlightComposite | undefined = new FurnitureHighlightComposite();
    private _wiredHighlightSprite: IRoomObjectSprite | undefined = undefined;
    private _forcedAnimFrames: number = 0;
    private _updatesUntilFrameUpdate: number = 0;
    private _updatesUntilCleanup: number = Math.random() * 200 + 200;

    private _geometryUpdateCounter: number = -1;

    private _additions: Map<number, IAvatarAddition> = new Map();
    /** Build 140's `unk_9bffdb`: each addition's own transparency, without WIRED Set Visibility's. */
    private _additionAlphas: Map<number, number> = new Map();
    /** Build 140's cached `figureBounds`, until the figure, its posture, its angles or the scale change. */
    private _figureBounds: Rectangle | undefined = undefined;

    private _variableFxRoomData: IVariableFxVisualizationRoomData | undefined = undefined;
    private _variableFxReconciler: VariableFxStatusReconciler = new VariableFxStatusReconciler();
    private _variableFxManagerUpdateId: number = -1;

    public override initialize(data: IObjectVisualizationData): boolean {
        if (!(data instanceof AvatarVisualizationData)) return false;

        this._data = data;

        this.createSprites(AvatarVisualization.INITIAL_RESERVED_SPRITES);

        super.initialize(data);

        return true;
    }

    public override dispose(): void {
        if (this._disposed) return;

        // AS3 disposes every cached scale/effect image, not just the current one: they are held by
        // `AvatarRenderManager` until disposed, so skipping them leaked each avatar's render textures.
        this.resetAvatar();

        super.dispose();

        for (const addition of this._additions.values()) addition.dispose();

        this._additions.clear();
        this._additionAlphas.clear();
        this._variableFxRoomData = undefined;
        this._shadow = undefined;

        this._wiredHighlightComposite?.dispose();
        this._wiredHighlightComposite = undefined;
        this._wiredHighlightSprite?.dispose();
        this._wiredHighlightSprite = undefined;
        this._wiredHighlightFilters = undefined;
        this._wiredHighlightFilterCache.clear();

        this._disposed = true;
    }

    /** The room's Variable FX tables for users; set by the room when the visualization is created. */
    public get variableFxRoomData(): IVariableFxVisualizationRoomData | undefined {
        return this._variableFxRoomData;
    }

    public set variableFxRoomData(data: IVariableFxVisualizationRoomData | undefined) {
        this._variableFxRoomData = data;
        this._variableFxManagerUpdateId = -1;
    }

    public override update(geometry: IRoomGeometry, time: number, update: boolean, _skipUpdate: boolean): void {
        if (!this.object || !geometry || !this._data) return;

        if (--this._updatesUntilCleanup <= 0 && this._avatarImage) {
            this._avatarImage.disposeInactiveActionCache();

            this._updatesUntilCleanup = 500;
        }

        const shouldUpdateFrame = time >= this._lastUpdate + RoomObjectSpriteVisualization.UPDATE_TIME_INCREASER;

        if (shouldUpdateFrame) {
            this._lastUpdate += RoomObjectSpriteVisualization.UPDATE_TIME_INCREASER;

            if (this._lastUpdate + RoomObjectSpriteVisualization.UPDATE_TIME_INCREASER < time)
                this._lastUpdate = time - RoomObjectSpriteVisualization.UPDATE_TIME_INCREASER;
        }

        const scale = geometry.scale;
        const effect = this._effect;
        const alphaMultiplier = this._alphaMultiplier;
        const wiredAlpha = this._wiredAlpha;

        let didScaleUpdate = false;
        let didEffectUpdate = false;
        let otherUpdate = false;
        let objectUpdated = false;

        const modelUpdated = this.updateModel(this.object.model, scale, update);
        const highlightUpdated = this.updateWiredHighlight(this.object.model);

        if (this._forceUpdate) {
            this.resetAvatar();

            this._forceUpdate = false;
        }

        if (modelUpdated || scale !== this._scale || !this._avatarImage) {
            if (scale !== this._scale) {
                didScaleUpdate = true;

                this.updateScale(scale);
            }

            if (effect !== this._effect) didEffectUpdate = true;

            const didAlphaUpdate = (alphaMultiplier !== this._alphaMultiplier) || (wiredAlpha !== this._wiredAlpha);

            if (didScaleUpdate || !this._avatarImage || didEffectUpdate || didAlphaUpdate) {
                // Cached scale/effect images are disposed together by resetAvatar.
                this._avatarImage = this.createAvatarImage(scale, this._effect);

                if (!this._avatarImage) return;

                otherUpdate = true;

                this._updatesUntilFrameUpdate = 0;

                const sprite = this.getSprite(AvatarVisualization.SPRITE_INDEX_AVATAR);

                if (sprite && (this._avatarImage.isPlaceholder() || this._avatarImage.isBlocked())) {
                    sprite.alpha = 150 * this._alphaMultiplier * this._wiredAlpha;
                    sprite.color = this._avatarImage.isBlocked() ? AvatarVisualization.BLOCKED_AVATAR_COLOR : 0xFFFFFF;
                } else if (sprite) {
                    sprite.alpha = 255 * this._alphaMultiplier * this._wiredAlpha;
                    sprite.color = 0xFFFFFF;
                }
            }

            if (!this._avatarImage) return;

            if (didEffectUpdate && this._avatarImage.animationHasResetOnToggle) this._avatarImage.resetAnimationFrameCounter();

            this.updateShadow(scale);

            objectUpdated = this.updateObject(this.object, geometry, update, true);

            this.processActionsForAvatar();

            if (this._additions) {
                let index = this._extraSpritesStartIndex;

                for (const addition of this._additions.values()) {
                    const sprite = this.getSprite(index++);

                    if (!sprite) continue;

                    this.restoreAdditionAlpha(addition, sprite);
                    addition.update(sprite, scale);
                    this.applyAdditionAlpha(addition, sprite);
                }
            }

            this._scale = scale;
        } else {
            objectUpdated = this.updateObject(this.object, geometry, update);
        }

        if (shouldUpdateFrame && this._additions) {
            let index = this._extraSpritesStartIndex;

            for (const addition of this._additions.values()) {
                const sprite = this.getSprite(index++);

                if (!sprite) continue;

                this.restoreAdditionAlpha(addition, sprite);

                if (addition.animate(sprite)) this.updateSpriteCounter++;

                this.applyAdditionAlpha(addition, sprite);
            }

            if (this.removeEmptyStackedAdditions()) this.updateSpriteCounter++;
        }

        const update1 = objectUpdated || modelUpdated || didScaleUpdate;
        const update2 = (this._isAnimating || this._forcedAnimFrames > 0) && update && shouldUpdateFrame;

        if (update1) this._forcedAnimFrames = AvatarVisualization.ANIMATION_FRAME_UPDATE_INTERVAL;

        if (update1 || update2) {
            this.updateSpriteCounter++;

            if (shouldUpdateFrame) {
                this._forcedAnimFrames--;
                this._updatesUntilFrameUpdate--;
            }

            const changed = didScaleUpdate || modelUpdated || otherUpdate;

            if (!(this._updatesUntilFrameUpdate <= 0 || changed)) {
                if (highlightUpdated) this.updateWiredHighlightSprites();

                return;
            }

            // Flash runs this whole update on the frame tick, so a posture change and the move
            // that comes with it land together. Here the object moves every render frame: a
            // change between ticks redraws now, or a stood-up avatar keeps its sit image at the
            // new height until the next frame update. Only the tick advances the animation.
            if (shouldUpdateFrame || this._updatesUntilFrameUpdate <= 0) {
                this._avatarImage.updateAnimationByFrames(1);

                this._updatesUntilFrameUpdate = AvatarVisualization.ANIMATION_FRAME_UPDATE_INTERVAL;
            }

            let _local_20 = this._avatarImage.getCanvasOffsets();

            if (!_local_20 || _local_20.length < 3) _local_20 = AvatarVisualization.DEFAULT_CANVAS_OFFSETS;

            const sprite = this.getSprite(AvatarVisualization.SPRITE_INDEX_AVATAR);

            if (sprite) {
                const highlighted = this._highlightEnabled && this._highlight;

                const avatarImage = this._avatarImage.getImageWithCroppedTop(AvatarSetType.Full, highlighted || this._highlightVariableHolder);

                if (avatarImage) {
                    sprite.texture = avatarImage;

                    // Flash applies one or the other to the avatar bitmap, the hover highlight first.
                    if (highlighted) sprite.filters = AvatarVisualization.getHighlightFilters();
                    else if (this._highlightVariableHolder) sprite.filters = AvatarVisualization.getVariableHolderFilters();
                    else sprite.filters = AvatarVisualization.NO_FILTERS;

                    this.applyWiredHighlightLayerFilters(sprite);
                }

                if (sprite.texture) {
                    sprite.offsetX = (-1 * scale) / 2 + _local_20[0] - (sprite.texture.width - scale) / 2;
                    sprite.offsetY = -sprite.texture.height + scale / 4 + _local_20[1] + this._postureOffset;

                    if (this._posture === AvatarActionStateType.SnowwarDieBack || this._posture === AvatarActionStateType.SnowwarDieFront) sprite.offsetY += 20 * scale / 32;
                }

                if (this._isLaying) {
                    if (this._layInside) sprite.relativeDepth = -0.5;
                    else sprite.relativeDepth = AvatarVisualization.AVATAR_SPRITE_LAYING_DEPTH + _local_20[2];
                } else {
                    sprite.relativeDepth = AvatarVisualization.AVATAR_SPRITE_DEFAULT_DEPTH + _local_20[2];
                }

                if (this._ownUser) {
                    sprite.relativeDepth -= AvatarVisualization.AVATAR_OWN_DEPTH_ADJUST;
                    sprite.spriteType = RoomObjectSpriteTypeEnum.AvatarOwn;
                } else {
                    sprite.spriteType = RoomObjectSpriteTypeEnum.Avatar;
                }

                sprite.alpha = ((this._avatarImage.isPlaceholder() || this._avatarImage.isBlocked()) ? 150 : 255) * this._alphaMultiplier * this._wiredAlpha;
                sprite.skipMouseHandling = this._skipMouseHandling;
            }

            const typingBubble = this.getAddition(AvatarVisualization.ADDITION_ID_TYPING_BUBBLE) as TypingBubbleAddition;

            if (typingBubble) {
                if (!this._isLaying) typingBubble.relativeDepth = AvatarVisualization.AVATAR_SPRITE_DEFAULT_DEPTH - 0.01 + _local_20[2];
                else typingBubble.relativeDepth = AvatarVisualization.AVATAR_SPRITE_LAYING_DEPTH - 0.01 + _local_20[2];
            }

            this._isAnimating = this._avatarImage.isAnimating();

            let _local_21 = AvatarVisualization.INITIAL_RESERVED_SPRITES;
            const direction = this._avatarImage.getDirection();
            const avatarSpriteData = this._avatarImage.avatarSpriteData;
            const grayscaleColor = (avatarSpriteData && avatarSpriteData.paletteIsGrayscale && avatarSpriteData.reds) ? (avatarSpriteData.reds[0] & 0xFFFFFF) : undefined;

            for (const spriteData of this._avatarImage.getSprites()) {
                if (spriteData.id === AvatarVisualization.AVATAR_SPRITE_TAG) {
                    const sprite = this.getSprite(AvatarVisualization.SPRITE_INDEX_AVATAR);

                    if (sprite) {
                        const layerData = this._avatarImage.getLayerData(spriteData);

                        let offsetX = spriteData.getDirectionOffsetX(direction);
                        let offsetY = spriteData.getDirectionOffsetY(direction);

                        if (layerData) {
                            offsetX += layerData.dx;
                            offsetY += layerData.dy;
                        }

                        if (scale < RoomGeometryScaleType.AvatarSizeNormal) {
                            offsetX /= 2;
                            offsetY /= 2;
                        }

                        if (!this._canStandUp) {
                            sprite.offsetX += offsetX;
                            sprite.offsetY += offsetY;
                        }
                    }
                } else {
                    const sprite = this.getSprite(_local_21);

                    if (sprite) {
                        sprite.alphaTolerance = AlphaTolerance.MATCH_NOTHING;
                        // AvatarVisualization.as:1269 (WIN63-202610201032).
                        sprite.alpha = 255 * this._alphaMultiplier * this._wiredAlpha;
                        sprite.visible = true;

                        const layerData = this._avatarImage.getLayerData(spriteData);

                        let frameNumber = 0;
                        let offsetX = spriteData.getDirectionOffsetX(direction);
                        let offsetY = spriteData.getDirectionOffsetY(direction);
                        const offsetZ = spriteData.getDirectionOffsetZ(direction);
                        let dd = 0;

                        if (spriteData.hasDirections) dd = direction;

                        if (layerData) {
                            frameNumber = layerData.animationFrame;
                            offsetX += layerData.dx;
                            offsetY += layerData.dy;
                            dd += layerData.dd;
                        }

                        if (scale < RoomGeometryScaleType.AvatarSizeNormal) {
                            offsetX /= 2;
                            offsetY /= 2;
                        }

                        if (dd < 0) dd += 8;
                        else if (dd > 7) dd -= 8;

                        const assetName = `${this._avatarImage.getScale()}_${spriteData.member}_${dd}_${frameNumber}`;
                        // Flash `AvatarImage.getAsset`: through the avatar's alias collection, so an effect's aliased sprites draw
                        const asset = this._avatarImage.getAsset(assetName);

                        if (!asset || !asset.texture) continue;

                        sprite.texture = asset.texture;
                        sprite.offsetX = asset.offsetX - scale / 2 + offsetX;
                        sprite.offsetY = asset.offsetY + offsetY;
                        sprite.flipH = asset.flipH;
                        // Flash leaves the `h_std_fx` / `h_std_sd` (shadow) sprites out of the palette tint
                        sprite.color = (grayscaleColor !== undefined && !assetName.includes('h_std_fx') && !assetName.includes('h_std_sd')) ? grayscaleColor : 0xFFFFFF;

                        if (spriteData.hasStaticY) {
                            sprite.offsetY += this._verticalOffset * scale / (2 * AvatarVisualization.BASE_Y_SCALE);
                        } else {
                            sprite.offsetY += this._postureOffset;
                        }

                        if (this._isLaying) {
                            sprite.relativeDepth
                                = AvatarVisualization.AVATAR_SPRITE_LAYING_DEPTH - 0.001 * this.totalSprites * offsetZ;
                        } else {
                            sprite.relativeDepth
                                = AvatarVisualization.AVATAR_SPRITE_DEFAULT_DEPTH - 0.001 * this.totalSprites * offsetZ;
                        }

                        if (spriteData.ink === 33) sprite.blendMode = 'add';
                        else sprite.blendMode = 'normal';

                        if (sprite.filters.length) sprite.filters = AvatarVisualization.NO_FILTERS;
                        if (sprite.blendMode !== 'add') this.applyWiredHighlightLayerFilters(sprite);
                    }

                    _local_21++;
                }
            }

            this.updateWiredHighlightSprites();
        } else if (highlightUpdated) {
            this.updateWiredHighlightSprites();
            this.updateSpriteCounter++;
        }
    }

    /** The addition sees its sprite with the transparency it left it with, so a hidden avatar's does not fade a little more each frame. */
    private restoreAdditionAlpha(addition: IAvatarAddition, sprite: IRoomObjectSprite): void {
        const alpha = this._additionAlphas.get(addition.id) ?? 255;

        if (sprite.alpha !== alpha) sprite.alpha = alpha;
    }

    /** Build 140's `skipMouseHandling(addition, sprite)`: WIRED Set Visibility on a user fades its bubbles as well. */
    private applyAdditionAlpha(addition: IAvatarAddition, sprite: IRoomObjectSprite): void {
        this._additionAlphas.set(addition.id, sprite.alpha);

        const alpha = Math.trunc(sprite.alpha * this._wiredAlpha);

        if (sprite.alpha !== alpha) sprite.alpha = alpha;
    }

    /** Flash `updateWiredHighlight`: whether the published type, quantized strength or colour changed. */
    private updateWiredHighlight(model: IRoomObjectModel): boolean {
        const typeValue = model.getValue<number>(RoomObjectVariableEnum.FurnitureWiredHighlightType);
        const type = (typeValue === undefined || isNaN(typeValue)) ? 0 : Math.trunc(typeValue);
        const strength = FurnitureHighlightFilters.quantizeStrength(model.getValue<number>(RoomObjectVariableEnum.FurnitureWiredHighlightStrength));
        const colorValue = model.getValue<number>(RoomObjectVariableEnum.FurnitureWiredHighlightColor);
        const color = (colorValue === undefined || isNaN(colorValue)) ? 0xFFFFFF : (colorValue & 0xFFFFFF);

        if (type === this._wiredHighlightType && strength === this._wiredHighlightStrength && color === this._wiredHighlightColor) return false;

        if (type !== this._wiredHighlightType || color !== this._wiredHighlightColor) this._wiredHighlightFilterCache.clear();

        this._wiredHighlightType = type;
        this._wiredHighlightStrength = strength;
        this._wiredHighlightColor = color;

        if (strength === 0) {
            this._wiredHighlightFilters = undefined;
        } else {
            if (!this._wiredHighlightFilterCache.has(strength)) this._wiredHighlightFilterCache.set(strength, FurnitureHighlightFilters.create(type, color, strength));

            this._wiredHighlightFilters = this._wiredHighlightFilterCache.get(strength);
        }

        return true;
    }

    /** A highlight's colour matrix (Darken, Color tint, Brighten) goes after the sprite's own filters; its glows are the composite's. */
    private applyWiredHighlightLayerFilters(sprite: IRoomObjectSprite): void {
        if (!this._wiredHighlightFilters || FurnitureHighlightFilters.usesCompositeSilhouette(this._wiredHighlightType)) return;

        sprite.filters = sprite.filters.concat(this._wiredHighlightFilters);
    }

    /**
     * Flash `updateWiredHighlightSprites`: the glow round the avatar's own sprites (the figure and its effect's,
     * not the shadow or the additions), behind them.
     */
    private updateWiredHighlightSprites(): void {
        const composite = this._wiredHighlightComposite;

        if (!composite) return;

        if (!FurnitureHighlightFilters.usesCompositeSilhouette(this._wiredHighlightType) || !this._wiredHighlightFilters) {
            composite.clear(this._wiredHighlightSprite, true);

            if (!FurnitureHighlightFilters.usesCompositeSilhouette(this._wiredHighlightType)) this.reapplyWiredHighlightLayerFilters();

            return;
        }

        const sources: IRoomObjectSprite[] = [];

        for (let index = 0; index < this._extraSpritesStartIndex; index++) {
            if (index === AvatarVisualization.SPRITE_INDEX_SHADOW) continue;

            const sprite = this.getSprite(index);

            if (!sprite || !sprite.visible || !sprite.texture || sprite.texture === Texture.EMPTY || sprite.alpha <= 0 || sprite.blendMode === 'add') continue;

            sources.push(sprite);
        }

        if (!this._wiredHighlightSprite) this._wiredHighlightSprite = new RoomObjectSprite();

        const avatarSprite = this.getSprite(AvatarVisualization.SPRITE_INDEX_AVATAR);

        composite.update(this._wiredHighlightSprite, sources, this._wiredHighlightFilters, avatarSprite?.alpha ?? 255, this.object?.type ?? '', this._direction, false, true);
    }

    /** A highlight change between frame redraws: the colour matrix is put on (or taken off) the sprites now. */
    private reapplyWiredHighlightLayerFilters(): void {
        for (let index = 0; index < this._extraSpritesStartIndex; index++) {
            if (index === AvatarVisualization.SPRITE_INDEX_SHADOW) continue;

            const sprite = this.getSprite(index);

            if (!sprite || sprite.blendMode === 'add') continue;

            const base = (index === AvatarVisualization.SPRITE_INDEX_AVATAR) ? AvatarVisualization.getAvatarBaseFilters(sprite.filters) : AvatarVisualization.NO_FILTERS;

            sprite.filters = this._wiredHighlightFilters ? base.concat(this._wiredHighlightFilters) : base;
        }
    }

    /** The avatar sprite's filters without a highlight's colour matrix: the hover or variable holder filters, if any. */
    private static getAvatarBaseFilters(current: Filter[]): Filter[] {
        if (current.includes(AvatarVisualization.getHighlightFilters()[0])) return AvatarVisualization.getHighlightFilters();
        if (current.includes(AvatarVisualization.getVariableHolderFilters()[0])) return AvatarVisualization.getVariableHolderFilters();

        return AvatarVisualization.NO_FILTERS;
    }

    /** Flash `additionalSpriteCount` / `getAdditionalSprite`: the highlight composite, drawn after the avatar's sprites. */
    public override get additionalSpriteCount(): number {
        return this._wiredHighlightSprite ? 1 : 0;
    }

    public override getAdditionalSprite(index: number): IRoomObjectSprite | undefined {
        return (index === 0) ? this._wiredHighlightSprite : undefined;
    }

    /** Build 145's `unk_bba2da`: the shadow sprite, which `:screenshot noshadows` leaves undrawn. */
    public get shadowSprite(): IRoomObjectSprite | undefined {
        return this.getSprite(AvatarVisualization.SPRITE_INDEX_SHADOW);
    }

    /**
     * Build 145's `unk_b49ae0`: the typing bubble's sprite while one shows, which `:screenshot`
     * leaves out. An addition's sprite follows the avatar's own, in the order the additions came.
     */
    public get typingBubbleSprite(): IRoomObjectSprite | undefined {
        const addition = this._additions.get(AvatarVisualization.ADDITION_ID_TYPING_BUBBLE);

        if (!addition) return undefined;

        return this.getSprite(this._extraSpritesStartIndex + [ ...this._additions.values() ].indexOf(addition));
    }

    /**
     * Build 145's `unk_d11e6b` is the avatar's image without the hover glow or the variable holder
     * look, for `:screenshot` to draw in place of the one shown. Those looks are filters on the
     * avatar sprite here, so this is the filters that make whichever of them it carries.
     */
    public get avatarLookFilters(): Filter[] {
        const sprite = this.getSprite(AvatarVisualization.SPRITE_INDEX_AVATAR);

        return sprite ? AvatarVisualization.getAvatarBaseFilters(sprite.filters) : AvatarVisualization.NO_FILTERS;
    }

    /**
     * Flash `getSpriteList`: the avatar as the camera's server render draws it (`SpriteDataCollector`
     * places these at the avatar's spot) - its figure's parts, its effect's sprites at the normal
     * size, and the shadow sprite last.
     *
     * Build 128 `AvatarVisualization.getSpriteList`: the shadow's z is its depth relative to the
     * avatar sprite's. An avatar that cannot stand up has its room sprite moved by the effect's
     * `avatar` sprite offset (in `update`), which the figure's parts here do not take, so the
     * effect's sprites and the shadow are moved back by that offset to keep their place on it.
     */
    public override getSpriteList(): RoomObjectSpriteData[] {
        if (!this._avatarImage) return [];

        let shadow: RoomObjectSpriteData | undefined = undefined;
        const shadowSprite = this.getSprite(AvatarVisualization.SPRITE_INDEX_SHADOW);

        if (shadowSprite) {
            shadow = new RoomObjectSpriteData();
            shadow.alpha = shadowSprite.alpha;
            shadow.x = shadowSprite.offsetX;
            shadow.y = shadowSprite.offsetY;
            shadow.name = shadowSprite.name;
            shadow.width = shadowSprite.width;
            shadow.height = shadowSprite.height;
            shadow.z = shadowSprite.relativeDepth - (this.getSprite(AvatarVisualization.SPRITE_INDEX_AVATAR)?.relativeDepth ?? 0);
        }

        const sprites = this._avatarImage.getServerRenderData();
        const spriteDataList = this._avatarImage.getSprites();
        const direction = this._avatarImage.getDirection();
        // Flash places the effect sprites for the large (64) avatar, whatever the room's zoom
        const scale = 64;
        let avatarOffsetY = 0;

        if (!this._canStandUp) {
            for (const spriteData of spriteDataList) {
                if (spriteData.id === AvatarVisualization.AVATAR_SPRITE_TAG) avatarOffsetY += spriteData.getDirectionOffsetY(direction) + (this._avatarImage.getLayerData(spriteData)?.dy ?? 0);
            }
        }

        if (shadow) shadow.y -= avatarOffsetY;

        for (const spriteData of spriteDataList) {
            const layerData = this._avatarImage.getLayerData(spriteData);

            let frameNumber = 0;
            let offsetX = spriteData.getDirectionOffsetX(direction);
            let offsetY = spriteData.getDirectionOffsetY(direction);
            const offsetZ = spriteData.getDirectionOffsetZ(direction);
            let dd = spriteData.hasDirections ? direction : 0;

            if (layerData) {
                frameNumber = layerData.animationFrame;
                offsetX += layerData.dx;
                offsetY += layerData.dy;
                dd += layerData.dd;
            }

            if (dd < 0) dd += 8;
            else if (dd > 7) dd -= 8;

            const assetName = `${this._avatarImage.getScale()}_${spriteData.member}_${dd}_${frameNumber}`;
            const asset = this._avatarImage.getAsset(assetName);

            if (!asset) continue;

            const sprite = new RoomObjectSpriteData();

            sprite.x = asset.offsetX - (scale / 2) + offsetX;
            sprite.y = asset.offsetY + offsetY - avatarOffsetY;

            if (spriteData.hasStaticY) sprite.y += this._verticalOffset * scale / (2 * AvatarVisualization.BASE_Y_SCALE);

            if (spriteData.ink === 33) sprite.blendMode = 'add';

            sprite.name = assetName;
            sprite.z = (this._isLaying ? AvatarVisualization.AVATAR_SPRITE_LAYING_DEPTH : 0) - 0.001 * this.totalSprites * offsetZ;
            // Build 128's nudge: an effect sprite no longer ties with a figure part at the same z
            sprite.z += 37e-12;
            sprite.width = asset.rectangle ? asset.rectangle.width : 60;
            sprite.height = asset.rectangle ? asset.rectangle.height : 60;

            sprites.push(sprite);
        }

        const avatarSpriteData = this._avatarImage.avatarSpriteData;

        if (avatarSpriteData?.paletteIsGrayscale && avatarSpriteData.reds) {
            const color = avatarSpriteData.reds[0].toString();

            for (const sprite of sprites) {
                if ((sprite.name.indexOf('h_std_fx') === -1) && (sprite.name.indexOf('h_std_sd') === -1)) sprite.color = color;
            }
        }

        if (shadow) sprites.push(shadow);

        return sprites;
    }

    private static getHighlightFilters(): Filter[] {
        if (!AvatarVisualization.HIGHLIGHT_FILTERS) AvatarVisualization.HIGHLIGHT_FILTERS = [ createFlashGlowFilter(0xFFFFFF, 1, 6, 6) ];

        return AvatarVisualization.HIGHLIGHT_FILTERS;
    }

    private static getVariableHolderFilters(): Filter[] {
        if (!AvatarVisualization.VARIABLE_HOLDER_FILTERS) {
            const tint = new ColorMatrixFilter();

            tint.matrix = [ 0.9, 0, 0, 0, 0, 0, 1, 0, 0, 40 / 255, 0, 0, 1, 0, 80 / 255, 0, 0, 0, 0.85, 0 ];

            AvatarVisualization.VARIABLE_HOLDER_FILTERS = [ tint, createFlashGlowFilter(0xBBF7FA, 1, 4, 4, 4, 1, true, false) ];
        }

        return AvatarVisualization.VARIABLE_HOLDER_FILTERS;
    }

    private createAvatarImage(scale: RoomGeometryScaleType, effectId: number, forBounds: boolean = false): IAvatarImage | undefined {
        let cachedImage: IAvatarImage | undefined;
        let imageName = forBounds ? `figureBounds-${this._gender}-${scale}` : ('avatarImage' + scale.toString());

        if (!effectId) {
            cachedImage = this._cachedAvatars.getValue(imageName);
        } else {
            imageName += '-' + effectId;

            cachedImage = this._cachedAvatarEffects.getValue(imageName);
        }

        if (!cachedImage && this._figure && this._figure.length > 0) {
            cachedImage = this._data?.createAvatarImage(this._figure, scale, this._gender, this, this, this._blocked);

            if (cachedImage) {
                if (!effectId) {
                    this._cachedAvatars.add(imageName, cachedImage);
                } else {
                    if (this._cachedAvatarEffects.length >= AvatarVisualization.MAX_AVATARS_WITH_EFFECT) {
                        const cacheKey = this._cachedAvatarEffects.getKey(0);

                        if (cacheKey !== undefined) this._cachedAvatarEffects.remove(cacheKey)?.dispose();
                    }

                    this._cachedAvatarEffects.add(imageName, cachedImage);
                }
            }
        }

        return cachedImage;
    }

    protected updateObject(
        object: IRoomObject,
        geometry: IRoomGeometry,
        update: boolean,
        _arg_4: boolean = false,
    ): boolean {
        if (
            !_arg_4
            && this.updateObjectCounter === object.updateCounter
            && this._geometryUpdateCounter === geometry.updateId
        )
            return false;

        let didUpdate = update;

        let direction = ((object.getDirection().x - geometry.direction.x) % 360 + 360) % 360;
        let headDirection = this._headDirection;

        if (this._posture === AvatarActionStateType.Sit && this._canStandUp) {
            direction -= (direction % 90) - 45;
        }

        if (this._posture === AvatarActionStateType.Float) headDirection = direction;
        else headDirection -= geometry.direction.x;

        headDirection = (headDirection % 360 + 360) % 360;

        if ((this._posture === AvatarActionStateType.Sit && this._canStandUp) || this._posture === AvatarActionStateType.SnowwarDieBack || this._posture === AvatarActionStateType.SnowwarDieFront) headDirection -= headDirection % 90 - 45;

        // The bounds are the figure's at rest: a habbicon's spin does not turn them.
        if (direction !== this._restAngle || headDirection !== this._restHeadAngle) {
            this._restAngle = direction;
            this._restHeadAngle = headDirection;
            this._figureBounds = undefined;
        }

        if (this._habbiconSpinOffset !== 0) {
            direction = AvatarVisualization.normalizeDirectionAngle(direction + this._habbiconSpinOffset);
            headDirection = AvatarVisualization.normalizeDirectionAngle(headDirection + this._habbiconSpinOffset);
        }

        if (direction !== this._angle || _arg_4) {
            didUpdate = true;

            this._angle = direction;

            direction = ((direction - 112.5) + 360) % 360;

            this._avatarImage?.setDirectionAngle(AvatarSetType.Full, direction);
        }

        if (headDirection !== this._headAngle || _arg_4) {
            didUpdate = true;

            this._headAngle = headDirection;

            if (this._headAngle !== this._angle) {
                headDirection = ((headDirection - 112.5) + 360) % 360;

                this._avatarImage?.setDirectionAngle(AvatarSetType.Head, headDirection);
            }
        }

        this._geometryUpdateCounter = geometry.updateId;

        this.updateObjectCounter = this.object.updateCounter;

        return didUpdate;
    }

    protected updateModel(model: IRoomObjectModel, scale: RoomGeometryScaleType, update: boolean): boolean {
        if (!model) return false;

        const variableFxManagerUpdateId = this._variableFxRoomData?.variableFxVisualizationManager.updateId ?? -1;

        if (this.updateModelCounter === model.updateCounter && variableFxManagerUpdateId === this._variableFxManagerUpdateId) return false;

        this._variableFxManagerUpdateId = variableFxManagerUpdateId;

        let needsUpdate = false;

        if (this.reconcileVariableFxStatuses(model.getValue<IVariableFxStatusModelData | undefined>(RoomObjectVariableEnum.VariableFxStatuses))) needsUpdate = true;

        const talk = model.getValue<number>(RoomObjectVariableEnum.FigureTalk) > 0 && update;

        if (talk !== this._talk) {
            this._talk = talk;

            needsUpdate = true;
        }

        const expression = model.getValue<number>(RoomObjectVariableEnum.FigureExpression);

        if (expression !== this._expression) {
            this._expression = expression;

            needsUpdate = true;
        }

        const sleep = model.getValue<number>(RoomObjectVariableEnum.FigureSleep) > 0;

        if (sleep !== this._sleep) {
            this._sleep = sleep;

            needsUpdate = true;
        }

        const blink = model.getValue<number>(RoomObjectVariableEnum.FigureBlink) > 0 && update;

        if (blink !== this._blink) {
            this._blink = blink;

            needsUpdate = true;
        }

        const gesture = model.getValue<number>(RoomObjectVariableEnum.FigureGesture) || 0;

        if (gesture !== this._gesture) {
            this._gesture = gesture;

            needsUpdate = true;
        }

        const posture = model.getValue<AvatarActionStateType>(RoomObjectVariableEnum.FigurePosture);

        if (posture !== this._posture) {
            this._posture = posture;
            this._figureBounds = undefined;

            needsUpdate = true;
        }

        const postureParameter = model.getValue<number>(RoomObjectVariableEnum.FigurePostureParameter);

        if (postureParameter !== this._postureParameter) {
            this._postureParameter = postureParameter;
            this._figureBounds = undefined;

            needsUpdate = true;
        }

        const canStandUp = model.getValue<boolean>(RoomObjectVariableEnum.FigureCanStandUp);

        if (canStandUp !== this._canStandUp) {
            this._canStandUp = canStandUp;

            needsUpdate = true;
        }

        const verticalOffset
            = model.getValue<number>(RoomObjectVariableEnum.FigureVerticalOffset) * AvatarVisualization.BASE_Y_SCALE;

        if (verticalOffset !== this._verticalOffset) {
            this._verticalOffset = verticalOffset;

            needsUpdate = true;
        }

        const dance = model.getValue<number>(RoomObjectVariableEnum.FigureDance) || 0;

        if (dance !== this._dance) {
            this._dance = dance;

            needsUpdate = true;
        }

        const effect = model.getValue<number>(RoomObjectVariableEnum.FigureEffect) || 0;

        if (effect !== this._effect) {
            this._effect = effect;

            needsUpdate = true;
        }

        const carryObject = model.getValue<number>(RoomObjectVariableEnum.FigureCarryObject) || 0;

        if (carryObject !== this._carryObject) {
            this._carryObject = carryObject;

            needsUpdate = true;
        }

        // Build 145: the object in use is the one carried while one is used, and a change redraws.
        const useObject = ((this._carryObject > 0) && ((model.getValue<number>(RoomObjectVariableEnum.FigureUseObject) || 0) > 0)) ? this._carryObject : 0;

        if (useObject !== this._useObject) {
            this._useObject = useObject;

            needsUpdate = true;
        }

        const headDirection = model.getValue<number>(RoomObjectVariableEnum.HeadDirection);

        if (headDirection !== this._headDirection) {
            this._headDirection = headDirection;

            needsUpdate = true;
        }

        let alphaMultiplier = model.getValue<number>(RoomObjectVariableEnum.FigureAlphaMultiplier);

        if (alphaMultiplier === undefined || alphaMultiplier === null || isNaN(alphaMultiplier)) alphaMultiplier = 1;

        if (alphaMultiplier !== this._alphaMultiplier) {
            this._alphaMultiplier = alphaMultiplier;

            needsUpdate = true;
        }

        // AvatarVisualization.as:535-543 (WIN63-202610201032): WIRED Set Visibility on a user.
        const wiredTransparency = model.getValue<number>(RoomObjectVariableEnum.FurnitureWiredTransparency);
        const wiredAlpha = ((wiredTransparency === undefined) || isNaN(wiredTransparency)) ? 1 : (1 - (Math.max(0, Math.min(100, wiredTransparency)) / 100));
        const skipMouseHandling = model.getValue<number>(RoomObjectVariableEnum.FurnitureWiredClickThrough) > 0;

        if ((wiredAlpha !== this._wiredAlpha) || (skipMouseHandling !== this._skipMouseHandling)) {
            this._wiredAlpha = wiredAlpha;
            this._skipMouseHandling = skipMouseHandling;

            needsUpdate = true;
        }

        let idleAddition = this.getAddition(AvatarVisualization.ADDITION_ID_IDLE_BUBBLE);

        if (this._sleep) {
            if (!idleAddition)

                idleAddition = this.addAddition(
                    new FloatingIdleZAddition(AvatarVisualization.ADDITION_ID_IDLE_BUBBLE, this),
                );

            needsUpdate = true;
        } else if (idleAddition) this.removeAddition(AvatarVisualization.ADDITION_ID_IDLE_BUBBLE);

        const isMuted = model.getValue<number>(RoomObjectVariableEnum.FigureIsMuted) > 0;

        let mutedAddition = this.getAddition(AvatarVisualization.ADDITION_ID_MUTED_BUBBLE);

        if (isMuted) {
            if (!mutedAddition)

                mutedAddition = this.addAddition(new MutedBubbleAddition(AvatarVisualization.ADDITION_ID_MUTED_BUBBLE, this));

            needsUpdate = true;
        } else {
            if (mutedAddition) {
                this.removeAddition(AvatarVisualization.ADDITION_ID_MUTED_BUBBLE);

                needsUpdate = true;
            }

            const isTyping = model.getValue<number>(RoomObjectVariableEnum.FigureIsTyping) > 0;

            const typingAddition = this.getAddition(AvatarVisualization.ADDITION_ID_TYPING_BUBBLE);

            // Build 145: a bubble already shown does not redraw the avatar every update.
            if (isTyping) {
                if (!typingAddition) {
                    this.addAddition(new TypingBubbleAddition(AvatarVisualization.ADDITION_ID_TYPING_BUBBLE, this));

                    needsUpdate = true;
                }
            } else if (typingAddition) {
                this.removeAddition(AvatarVisualization.ADDITION_ID_TYPING_BUBBLE);

                needsUpdate = true;
            }
        }

        const guideStatusValue = model.getValue<number>(RoomObjectVariableEnum.FigureGuideStatus) || 0;

        if (guideStatusValue !== AvatarGuideStatus.NONE) {
            this.removeAddition(AvatarVisualization.ADDITION_ID_GUIDE_STATUS_BUBBLE);
            this.addAddition(
                new GuideStatusBubbleAddition(AvatarVisualization.ADDITION_ID_GUIDE_STATUS_BUBBLE, this, guideStatusValue),
            );

            needsUpdate = true;
        } else if (this.getAddition(AvatarVisualization.ADDITION_ID_GUIDE_STATUS_BUBBLE)) {
            this.removeAddition(AvatarVisualization.ADDITION_ID_GUIDE_STATUS_BUBBLE);

            needsUpdate = true;
        }

        const isPlayingGame = model.getValue<number>(RoomObjectVariableEnum.FigureIsPlayingGame) > 0;

        let gameClickAddition = this.getAddition(AvatarVisualization.ADDITION_ID_GAME_CLICK_TARGET);

        if (isPlayingGame) {
            if (!gameClickAddition)

                gameClickAddition = this.addAddition(
                    new GameClickTargetAddition(AvatarVisualization.ADDITION_ID_GAME_CLICK_TARGET),
                );

            needsUpdate = true;
        } else if (gameClickAddition) this.removeAddition(AvatarVisualization.ADDITION_ID_GAME_CLICK_TARGET);

        // A habbicon in the stack, a new one for a new habbicon or a new trigger, none once the logic clears it.
        const habbiconId = model.getValue<number>(RoomObjectVariableEnum.FigureHabbicon) ?? 0;
        const habbiconTrigger = model.getValue<number>(RoomObjectVariableEnum.FigureHabbiconTriggerSequence) ?? 0;
        const habbiconStack = this.getStackedAdditions(habbiconId > 0);
        const habbicon = habbiconStack?.habbicon;

        if (habbiconId > 0) {
            if (!habbicon || (habbicon.habbiconId !== habbiconId) || (habbicon.triggerSequence !== habbiconTrigger)) habbiconStack?.setHabbicon(new HabbiconBubble(AvatarVisualization.ADDITION_ID_HABBICON_BUBBLE, habbiconId, habbiconTrigger, this));

            needsUpdate = true;
        } else if (habbicon) {
            habbiconStack?.clearHabbicon();

            if (habbiconStack?.isEmpty) this.removeAddition(AvatarVisualization.ADDITION_ID_STACKED_ADDITIONS);

            needsUpdate = true;
        }

        const habbiconSpinOffset = model.getValue<number>(RoomObjectVariableEnum.FigureHabbiconSpinOffset) ?? 0;

        if (habbiconSpinOffset !== this._habbiconSpinOffset) {
            this._habbiconSpinOffset = habbiconSpinOffset;

            needsUpdate = true;
        }

        const numberValue = model.getValue<number>(RoomObjectVariableEnum.FigureNumberValue);

        let numberAddition = this.getAddition(AvatarVisualization.ADDITION_ID_NUMBER_BUBBLE);

        if (numberValue > 0) {
            if (!numberAddition)

                numberAddition = this.addAddition(
                    new NumberBubbleAddition(AvatarVisualization.ADDITION_ID_NUMBER_BUBBLE, numberValue, this),
                );

            needsUpdate = true;
        } else if (numberAddition) {
            this.removeAddition(AvatarVisualization.ADDITION_ID_NUMBER_BUBBLE);

            // Build 145: the bubble's going redraws too.
            needsUpdate = true;
        }

        let expressionAddition = this.getAddition(AvatarVisualization.ADDITION_ID_EXPRESSION);

        if (this._expression > 0) {
            if (!expressionAddition) {
                expressionAddition = ExpressionAdditionFactory.getExpressionAddition(
                    AvatarVisualization.ADDITION_ID_EXPRESSION,
                    this._expression,
                    this,
                );

                if (expressionAddition) this.addAddition(expressionAddition);
            }
        } else if (expressionAddition) this.removeAddition(AvatarVisualization.ADDITION_ID_EXPRESSION);

        this.updateScale(scale);

        const gender = model.getValue<AvatarGenderType>(RoomObjectVariableEnum.Gender);

        if (gender !== this._gender) {
            this._gender = gender;
            this._figureBounds = undefined;

            needsUpdate = true;
        }

        if (this.updateFigure(model.getValue<string>(RoomObjectVariableEnum.Figure))) needsUpdate = true;

        let sign = model.getValue<number>(RoomObjectVariableEnum.FigureSign);

        if (sign === null) sign = -1;

        if (this._sign !== sign) {
            this._sign = sign;

            needsUpdate = true;
        }

        if (this.updateBlocked(model.getValue<number>(RoomObjectVariableEnum.Blocked) > 0)) needsUpdate = true;

        const highlightEnabled = model.getValue<number>(RoomObjectVariableEnum.FigureHighlightEnable) > 0;

        if (highlightEnabled !== this._highlightEnabled) {
            this._highlightEnabled = highlightEnabled;

            needsUpdate = true;
        }

        if (this._highlightEnabled) {
            const highlight = model.getValue<number>(RoomObjectVariableEnum.FigureHighlight) > 0;

            if (highlight !== this._highlight) {
                this._highlight = highlight;

                needsUpdate = true;
            }
        }

        const highlightVariableHolder = model.getValue<number>(RoomObjectVariableEnum.FigureHighlightVariableHolder) > 0;

        if (highlightVariableHolder !== this._highlightVariableHolder) {
            this._highlightVariableHolder = highlightVariableHolder;

            needsUpdate = true;
        }

        const ownUser = model.getValue<number>(RoomObjectVariableEnum.OwnUser) > 0;

        if (ownUser !== this._ownUser) {
            this._ownUser = ownUser;

            needsUpdate = true;
        }

        this.updateModelCounter = model.updateCounter;

        return needsUpdate;
    }

    /** Flash `updateBlocked`: the cached images are of the other figure, so they all go. */
    private updateBlocked(blocked: boolean): boolean {
        if (blocked === this._blocked) return false;

        this._blocked = blocked;

        this.resetAvatar();

        return true;
    }

    private updateScale(scale: RoomGeometryScaleType): void {
        if (scale !== this._scale) this._figureBounds = undefined;

        if (scale < RoomGeometryScaleType.AvatarSizeNormal) this._blink = false;

        if (this._posture === AvatarActionStateType.Sit || this._posture === AvatarActionStateType.Lay) {
            this._postureOffset = scale / 2;
        } else {
            this._postureOffset = 0;
        }

        this._layInside = false;
        this._isLaying = false;

        if (this._posture === AvatarActionStateType.Lay) {
            this._isLaying = true;

            if (this._postureParameter < 0) this._layInside = true;
        }
    }

    private processActionsForAvatar(): void {
        if (!this._avatarImage) return;

        this._avatarImage.initActionAppends();

        this._avatarImage.appendAction(AvatarActionStateType.Posture, this._posture, this._postureParameter);

        if (this._gesture > 0)
            this._avatarImage.appendAction(AvatarActionStateType.Gesture, AvatarActionStateTypeUtilities.getGesture(this._gesture) ?? 0);

        if (this._dance > 0) this._avatarImage.appendAction(AvatarActionStateType.Dance, this._dance);

        if (this._sign > -1) this._avatarImage.appendAction(AvatarActionStateType.Sign, this._sign);

        if (this._carryObject > 0) this._avatarImage.appendAction(AvatarActionStateType.CarryObject, this._carryObject);

        if (this._useObject > 0) this._avatarImage.appendAction(AvatarActionStateType.UseObject, this._useObject);

        if (this._talk) this._avatarImage.appendAction(AvatarActionStateType.Talk);

        if (this._sleep || this._blink) this._avatarImage.appendAction(AvatarActionStateType.Sleep);

        if (this._expression > 0) {
            const expression = AvatarActionStateTypeUtilities.getExpression(this._expression);

            if (expression !== undefined) {
                switch (expression) {
                    case AvatarActionStateType.Dance:
                        this._avatarImage.appendAction(AvatarActionStateType.Dance, 2);
                        break;
                    case AvatarActionStateType.Expression67:
                        this._avatarImage.appendAction(AvatarActionStateType.Dance, 'sixseven');
                        break;
                    default:
                        this._avatarImage.appendAction(expression);
                        break;
                }
            }
        }

        if (this._effect > 0) this._avatarImage.appendAction(AvatarActionStateType.Effect, this._effect);

        this._avatarImage.endActionAppends();

        this._isAnimating = this._avatarImage.isAnimating();

        let spriteCount = AvatarVisualization.INITIAL_RESERVED_SPRITES;

        for (const sprite of this._avatarImage.getSprites()) {
            if (sprite.id !== AvatarVisualization.AVATAR_SPRITE_TAG) spriteCount++;
        }

        if (spriteCount !== this.totalSprites) this.createSprites(spriteCount);

        this._extraSpritesStartIndex = spriteCount;

        if (this._additions) for (const _addition of this._additions.values()) this.createSprite();
    }

    private updateFigure(figure: string): boolean {
        if (this._figure === figure) return false;

        this._figure = figure;

        this.resetAvatar();

        return true;
    }

    public resetFigure(_figure: string): void {
        this._forceUpdate = true;
    }

    public resetEffect(_effect: number): void {
        this._forceUpdate = true;
    }

    private resetAvatar(): void {
        for (const avatar of this._cachedAvatars.getValues()) avatar?.dispose();

        for (const avatar of this._cachedAvatarEffects.getValues()) avatar?.dispose();

        this._cachedAvatars.reset();
        this._cachedAvatarEffects.reset();

        this._avatarImage = undefined;
        this._figureBounds = undefined;

        const sprite = this.getSprite(AvatarVisualization.SPRITE_INDEX_AVATAR);

        if (sprite) {
            sprite.texture = Texture.EMPTY;
            sprite.alpha = 255;
        }
    }

    private getAddition(id: number): IAvatarAddition | undefined {
        return this._additions.get(id);
    }

    private addAddition(addition: IAvatarAddition): IAvatarAddition {
        const existing = this.getAddition(addition.id);

        if (existing) return existing;

        this._additions.set(addition.id, addition);
        this._additionAlphas.set(addition.id, 255);

        return addition;
    }

    private removeAddition(id: number): void {
        const addition = this.getAddition(id);

        if (!addition) return;

        this._additions.delete(addition.id);
        this._additionAlphas.delete(addition.id);

        addition.dispose();
    }

    private reconcileVariableFxStatuses(data: IVariableFxStatusModelData | undefined): boolean {
        const hasStatuses = !!data && data.statusesByConfig.size > 0 && !!this._variableFxRoomData;
        const stackedAdditions = this.getStackedAdditions(hasStatuses);

        if (!stackedAdditions) return false;

        return this._variableFxReconciler.reconcile(data, this._variableFxRoomData?.variableFxVisualizationManager, this._variableFxRoomData?.variableFxAssetProvider, this._variableFxRoomData?.variableFxRendererRegistry, stackedAdditions.stack, StackedAdditions.LAYER_VARIABLE_FX, GetTickerTime());
    }

    private getStackedAdditions(create: boolean): StackedAdditions | undefined {
        let stackedAdditions = this.getAddition(AvatarVisualization.ADDITION_ID_STACKED_ADDITIONS) as StackedAdditions | undefined;

        if (!stackedAdditions && create) stackedAdditions = this.addAddition(new StackedAdditions(AvatarVisualization.ADDITION_ID_STACKED_ADDITIONS, this)) as StackedAdditions;

        return stackedAdditions;
    }

    /** Once every stacked addition has faded out the stack sprite goes away and the sprite list is rebuilt. */
    private removeEmptyStackedAdditions(): boolean {
        const stackedAdditions = this.getStackedAdditions(false);

        if (!stackedAdditions || !stackedAdditions.isEmpty) return false;

        this.removeAddition(AvatarVisualization.ADDITION_ID_STACKED_ADDITIONS);

        this._forceUpdate = true;

        return true;
    }

    private updateShadow(scale: RoomGeometryScaleType): void {
        this._shadow = undefined;

        const sprite = this.getSprite(AvatarVisualization.SPRITE_INDEX_SHADOW);

        if (!sprite) return;

        sprite.skipMouseHandling = this._skipMouseHandling;

        let hasShadow
            = this._posture === AvatarActionStateType.Walk || this._posture === AvatarActionStateType.Stand || (this._posture === AvatarActionStateType.Sit && this._canStandUp);

        if (this._effect === AvatarVisualization.SNOWBOARDING_EFFECT || this._effect === AvatarVisualization.FREEZE_EFFECT) hasShadow = false;

        if (hasShadow) {
            sprite.visible = true;

            if (!this._shadow || scale !== this._scale) {
                if (scale < RoomGeometryScaleType.AvatarSizeNormal) {
                    sprite.libraryAssetName = 'sh_std_sd_1_0_0';

                    this._shadow = GetAssetManager().getAsset(sprite.libraryAssetName);

                    sprite.offsetX = -8;
                    sprite.offsetY = this._canStandUp ? 6 : -3;
                } else {
                    sprite.libraryAssetName = 'h_std_sd_1_0_0';

                    this._shadow = GetAssetManager().getAsset(sprite.libraryAssetName);

                    sprite.offsetX = -17;
                    sprite.offsetY = this._canStandUp ? 10 : -7;
                }

                if (this._shadow && this._shadow.texture) {
                    sprite.texture = this._shadow.texture;
                    sprite.alpha = 50 * this._alphaMultiplier * this._wiredAlpha;
                    sprite.relativeDepth = 1;
                } else {
                    sprite.visible = false;
                }
            }
        } else {
            this._shadow = undefined;

            sprite.visible = false;
        }
    }

    /**
     * Build 140's `figureBounds`: where the figure itself draws around the object's screen location - as
     * it stands, sits or lies, without its effect, its bubbles or its shadow. Empty before the avatar
     * was drawn. The parts are measured where Flash looked at the pixels they draw.
     */
    public get figureBounds(): Rectangle {
        if (this._figureBounds) return this._figureBounds.clone();

        if (!this._avatarImage) return new Rectangle();

        const scale = this._scale;
        const image = this.createAvatarImage(scale, 0, true);

        if (!image) return new Rectangle();

        image.setDirectionAngle(AvatarSetType.Full, AvatarVisualization.normalizeDirectionAngle(this._restAngle - 112.5));
        image.initActionAppends();
        image.appendAction(AvatarActionStateType.Posture, this._posture, this._postureParameter);
        image.endActionAppends();

        if ((this._restHeadAngle !== this._restAngle) && (this._posture !== AvatarActionStateType.Lay)) image.setDirectionAngle(AvatarSetType.Head, AvatarVisualization.normalizeDirectionAngle(this._restHeadAngle - 112.5));

        const bounds = image.getDrawnBounds(AvatarSetType.Full);
        const size = image.getCanvasSize();

        if (!bounds || !size) return new Rectangle();

        let canvasOffsets = image.getCanvasOffsets();

        if (!canvasOffsets || canvasOffsets.length < 3) canvasOffsets = AvatarVisualization.DEFAULT_CANVAS_OFFSETS;

        bounds.x += Math.trunc(canvasOffsets[0] - (size.width / 2));
        bounds.y += Math.trunc(-size.height + (scale / 4) + canvasOffsets[1] + this._postureOffset);

        if (this._posture === AvatarActionStateType.SnowwarDieBack || this._posture === AvatarActionStateType.SnowwarDieFront) bounds.y += Math.trunc(20 * scale / 32);

        this._figureBounds = bounds;

        return bounds.clone();
    }

    /** Build 140's `unk_678ea6`: `figureBounds` moved by what the avatar's effect lifts or lowers it on average. */
    public get figureBoundsWithEffect(): Rectangle {
        const bounds = this.figureBounds;

        if (this._effect > 0 && this._avatarImage) bounds.y += this._avatarImage.getEffectOffsetY(!this._canStandUp);

        return bounds;
    }

    public get direction(): number {
        return this._direction;
    }

    /** `habbiconFacingDirection`: the way the avatar faces, for mirroring its habbicon - 1, -1 or 0. */
    public get habbiconFacingDirection(): number {
        if (!this._avatarImage) return 0;

        return AvatarVisualization.resolveHabbiconFacingDirection(this._avatarImage.getDirection());
    }

    /** `resolveHabbiconFacingDirection`: directions 0-2 face one way, 4-6 the other, 3 and 7 neither. */
    private static resolveHabbiconFacingDirection(direction: number): number {
        const normalized = ((direction % 8) + 8) % 8;

        if (normalized <= 2) return 1;
        if ((normalized >= 4) && (normalized <= 6)) return -1;

        return 0;
    }

    private static normalizeDirectionAngle(angle: number): number {
        return ((angle % 360) + 360) % 360;
    }

    public get posture(): AvatarActionStateType {
        return this._posture;
    }

    public get angle(): number {
        return this._angle;
    }
}
