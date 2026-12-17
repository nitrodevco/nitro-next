import { AvatarActionStateType, AvatarBodyPartType, AvatarDirectionAngle, AvatarFigurePartType, AvatarGeometryType, AvatarScaleType, AvatarSetType, IActiveActionData, IAnimationLayerData, IAvatarDataContainer, IAvatarEffectListener, IAvatarFigureContainer, IAvatarImage, IGraphicAsset, IPartColor, ISpriteDataContainer, RoomObjectSpriteData } from '@nitrodevco/nitro-api';
import { Container, Filter, ImageLike, Point, PointData, Rectangle, RenderTexture, Sprite, Texture } from 'pixi.js';

import { ExtendedSprite, GetTickerTime, TexturePool, TextureUtils } from '#renderer/utils';

import { ActiveActionData } from './actions';
import { AssetAliasCollection } from './alias';
import { AvatarFigureContainer } from './AvatarFigureContainer';
import { AvatarHitAlpha } from './AvatarHitAlpha';
import { AvatarStructure } from './AvatarStructure';
import { AvatarImageCache } from './cache';
import { EffectAssetDownloadManager } from './EffectAssetDownloadManager';

/** A full-figure render kept for re-use, with the row the figure starts at (for the cropped-top variant). */
export interface AvatarImageCachedFullImage {
    texture: RenderTexture;
    topCropY: number;
}

export class AvatarImage implements IAvatarImage, IAvatarEffectListener {
    private static DEFAULT_DIRECTION: number = 2;
    private static DEFAULT_AVATAR_SET: AvatarSetType = AvatarSetType.Full;
    /** The idle postures loop over 8 frames, everything else over 4 (the full-image cache key). */
    private static MAX_IDLE_FRAMES: number = 8;
    private static MAX_OTHER_FRAMES: number = 4;
    private static IDLE_ACTION_STRINGS: string[] = [ AvatarActionStateType.Stand, AvatarActionStateType.Lay, AvatarActionStateType.Sit ];
    /**
     * The frames the full image cache has no key for that an avatar keeps (`_signatureFrames`): a talk,
     * wave or dance repeats a few frames per direction (the longest dance 16), and a turned head or a
     * walk under them multiplies that by a little.
     */
    private static MAX_SIGNATURE_FRAMES: number = 24;
    private static DEFAULT_FIGURE: string = 'hr-893-45.hd-180-2.ch-210-66.lg-270-82.sh-300-91.wa-2007-.ri-1-';

    protected _structure: AvatarStructure;
    protected _assets: AssetAliasCollection;
    protected _effectManager: EffectAssetDownloadManager | undefined;
    protected _effectListener: IAvatarEffectListener | undefined;
    protected _figure: IAvatarFigureContainer;
    protected _scale: AvatarScaleType;
    /** Flash `h_50`: rendered from the large assets and halved. */
    protected _largeScaledSmall: boolean;
    protected _cache: AvatarImageCache;
    protected _mainDirection: number;
    protected _headDirection: number;
    protected _mainAction: IActiveActionData;
    protected _defaultAction: IActiveActionData;
    protected _actions: ActiveActionData[];
    protected _canvasOffsets: number[] = [];
    protected _image: RenderTexture | undefined = undefined;
    /** `_image` belongs to a cache (the full image cache or `_signatureFrames`), not to `_image`: never released or drawn over from there. */
    protected _isCachedImage: boolean = false;
    /** A view of `_image` without the empty rows above the figure. */
    protected _croppedTopImage: Texture | undefined = undefined;
    /** The first row `_image` has figure pixels on; -1 until the image is rendered. */
    protected _topCropY: number = -1;
    protected _avatarSpriteData: IAvatarDataContainer | undefined = undefined;
    protected _disposed: boolean = false;
    protected _sortedActions: IActiveActionData[] = [];
    private _fullImageCache: Map<string, AvatarImageCachedFullImage> = new Map();
    /** The cached frames by what they are made of (`getImageInternal`): one texture for the same picture under several keys. */
    private _fullImageBySignature: Map<string, AvatarImageCachedFullImage> = new Map();
    /**
     * The frames the full image cache has no key for (a talk, a dance, a turned head), by signature,
     * least recently shown first: their textures are owned here alone - a key that takes one over
     * takes it out - and go back to the pool past `MAX_SIGNATURE_FRAMES`. Per image, even where the
     * full image cache is shared (`PlaceHolderAvatarImage`).
     */
    private _signatureFrames: Map<string, AvatarImageCachedFullImage> = new Map();
    private static readonly _objectIds = new WeakMap<object, number>();
    private static readonly _partSignatures = new WeakMap<Container, string>();
    private static _nextObjectId = 1;
    private _frameCounter: number = 0;
    private _directionOffset: number = 0;
    private _changes: boolean = true;
    private _sprites: ISpriteDataContainer[] = [];
    private _isAnimating: boolean = false;
    private _animationHasResetOnToggle: boolean = false;
    private _actionsSorted: boolean = false;
    private _lastActionsString: string = '';
    private _currentActionsString: string = '';
    private _useFullImageCache: boolean = false;
    private _effectIdInUse: number = -1;
    /** The running effect's animation id and the frame it started on: its layers count from there. */
    private _effectAnimationId: string | undefined = undefined;
    private _effectAnimationStartFrame: number = 0;
    private _animationFrameCount: number = 0;
    private _cachedBodyParts: AvatarBodyPartType[] = [];
    private _cachedBodyPartsDirection: number = -1;
    private _cachedBodyPartsGeometryType: AvatarGeometryType | undefined = undefined;
    private _cachedBodyPartsAvatarSet: AvatarSetType | undefined = undefined;
    private _onDisposed: ((image: AvatarImage) => void) | undefined;
    /**
     * The tree a set is laid out in for rendering, reused by every render: an animating avatar is
     * re-rendered every few frames, and a fresh tree (a root, a container per part and the render
     * group Pixi gives the root) was ~14KB of garbage each time. Only ever used synchronously.
     */
    private _setContainer: Container | undefined = undefined;
    /** The parts of the frame last drawn into `_image`, for its hit test (`AvatarHitAlpha`). */
    private readonly _hitAlpha = new AvatarHitAlpha();
    private _setPartContainers: Container[] = [];
    private _setPartCount: number = 0;
    private _setImageFilter: Filter | undefined = undefined;

    constructor(structure: AvatarStructure, assets: AssetAliasCollection, container: AvatarFigureContainer | undefined, scale: AvatarScaleType, effectManager: EffectAssetDownloadManager | undefined = undefined, effectListener: IAvatarEffectListener | undefined = undefined, onDisposed: ((image: AvatarImage) => void) | undefined = undefined) {
        this._structure = structure;
        this._assets = assets;
        this._effectManager = effectManager;
        this._effectListener = effectListener;
        this._onDisposed = onDisposed;
        this._largeScaledSmall = false;

        if (!scale) scale = AvatarScaleType.Large;
        else if (scale === AvatarScaleType.LargeToSmall) {
            this._largeScaledSmall = true;

            scale = AvatarScaleType.Small;
        }

        if (!container) container = new AvatarFigureContainer(AvatarImage.DEFAULT_FIGURE);

        this._figure = container;
        this._scale = scale;
        this._cache = new AvatarImageCache(this._structure, this, this._assets, this._scale, this._largeScaledSmall);

        this.setDirection(AvatarImage.DEFAULT_AVATAR_SET, AvatarImage.DEFAULT_DIRECTION);

        this._actions = [];
        this._defaultAction = new ActiveActionData(AvatarActionStateType.Stand);
        this._defaultAction.definition = this._structure.getDefaultActionDefinition();
        this._mainAction = this._defaultAction;

        this.resetActions();
    }

    public dispose(): void {
        if (this._disposed) return;

        if (this._image && !this._isCachedImage) TexturePool.releaseTexture(this._image);

        this._image = undefined;

        this.disposeCroppedTopImage();

        // The part images belong to the cache; only the containers holding them go.
        for (const partContainer of this._setPartContainers) partContainer.destroy({ children: false });

        this._setPartContainers = [];
        this._setContainer?.destroy({ children: false });
        this._setContainer = undefined;

        if (this._cache) this._cache.dispose();

        this.disposeFullImageCache();
        this.disposeSignatureFrames();

        this._disposed = true;

        if (this._onDisposed) this._onDisposed(this);
    }

    /** Flash `resetCache`: everything rendered is thrown away, the next `getImage` starts from the current assets. */
    public resetCache(): void {
        if (this._cache) this._cache.reset();

        this.disposeFullImageCache();
        this.disposeSignatureFrames();

        this._cachedBodyParts = [];
        this._cachedBodyPartsDirection = -1;
        this._cachedBodyPartsGeometryType = undefined;
        this._cachedBodyPartsAvatarSet = undefined;
        this._lastActionsString = '';
        this._actionsSorted = false;
        this._changes = true;

        if (this._image && !this._isCachedImage) TexturePool.releaseTexture(this._image);

        this._image = undefined;
        this._isCachedImage = false;

        this.disposeCroppedTopImage();

        this._topCropY = -1;
        this._frameCounter = 0;
    }

    public setDirection(setType: AvatarSetType, direction: number): void {
        direction = (direction + this._directionOffset);

        if (direction < AvatarDirectionAngle.MIN_DIRECTION) direction = AvatarDirectionAngle.MAX_DIRECTION + (direction + 1);

        if (direction > AvatarDirectionAngle.MAX_DIRECTION) direction = direction - (AvatarDirectionAngle.MAX_DIRECTION + 1);

        if (this._structure.isMainAvatarSet(setType)) this._mainDirection = direction;

        if (setType === AvatarSetType.Head || setType === AvatarSetType.Full) {
            if (setType === AvatarSetType.Head && this.isHeadTurnPreventedByAction()) direction = this._mainDirection;

            this._headDirection = direction;
        }

        this._cache.setDirection(setType, direction);
        this._changes = true;
    }

    public setDirectionAngle(setType: AvatarSetType, angle: number): void {
        this.setDirection(setType, Math.floor(angle / 45));
    }

    /** An effect's sprite layers count frames from the frame the effect was appended on. */
    public getLayerData(sprite: ISpriteDataContainer): IAnimationLayerData | undefined {
        let frame = this._frameCounter;

        if (sprite.animation.id === this._effectAnimationId) frame -= this._effectAnimationStartFrame;

        return this._structure.getBodyPartData(sprite.animation.id, frame, sprite.id);
    }

    public updateAnimationByFrames(frame: number = 1): void {
        this._frameCounter += frame;
        this._changes = true;
    }

    public resetAnimationFrameCounter(): void {
        this._frameCounter = 0;
        this._effectAnimationStartFrame = 0;
        this._changes = true;
    }

    public getImage(setType: AvatarSetType, hightlight: boolean, scale: number = 1): RenderTexture | undefined {
        return this.getImageInternal(setType, hightlight, scale, false) as RenderTexture | undefined;
    }

    public getImageWithCroppedTop(setType: AvatarSetType, hightlight: boolean, scale: number = 1): Texture | undefined {
        return this.getImageInternal(setType, hightlight, scale, true);
    }

    private getImageInternal(setType: AvatarSetType, hightlight: boolean, scale: number, croppedTop: boolean): Texture | undefined {
        if (!this._changes) {
            if (!croppedTop) return this._image;

            if (this._topCropY >= 0) return this.getCroppedTopImage();

            this._changes = true;
        }

        if (!this._mainAction?.definition) return undefined;

        if (!this._actionsSorted) this.endActionAppends();

        const cacheKey = this.getFullImageCacheKey();

        if (cacheKey) {
            const cached = this.getFullImage(cacheKey);

            // The view is kept while it frames the same pixels (`getCroppedTopImage`): an idle
            // avatar comes back to the frame it shows on every animation tick, and a new view of
            // it would be a texture change - a redraw of the room - twelve times a second.
            if (cached) return this.showCachedImage(cached, croppedTop);
        }

        const avatarCanvas = this._structure.getCanvas(this._scale, this._mainAction.definition.geometryType);

        if (!avatarCanvas) return undefined;

        const parts = this.getBodyParts(setType, this._mainAction.definition.geometryType, this._mainDirection);
        const container = this.beginSetContainer();

        let isCachable = true;
        let topY = avatarCanvas.height;
        // What the frame is made of: the canvas, the effect's filter and every part image where it goes.
        let signature = `${avatarCanvas.width}x${avatarCanvas.height}:${AvatarImage.objectId(this._avatarSpriteData?.imageFilter)}`;

        for (let i = parts.length - 1; i >= 0; i--) {
            const part = this._cache.getImageContainer(parts[i], this._frameCounter);

            if (!part || !part.image) continue;

            isCachable &&= part.isCacheable;

            // `regPoint` is already a copy.
            const point = part.regPoint;

            point.x += avatarCanvas.offset.x;
            point.y += avatarCanvas.offset.y;

            point.x += avatarCanvas.regPoint.x;
            point.y += avatarCanvas.regPoint.y;

            this.addSetPart(container, part.image, point.x, point.y);

            signature += `|${AvatarImage.partSignature(part.image)}@${point.x},${point.y}`;
            topY = Math.min(topY, point.y);
        }

        this.endSetContainer(container);

        /*
         * Frames built from the same part images in the same places share one texture, drawn once.
         * The idle cycle's eight cache keys and an animation's held frames are mostly the same
         * picture, and what the full image cache has no key for - a talk, a dance, a turned head -
         * repeats a few frames: the sprite keeps to those textures (an idle avatar stops redrawing
         * the room every animation tick), and an animating one draws no frame twice. A part that
         * is not ready yet (`isCachable`) or a reduced image is drawn in place every time.
         */
        const keepsFrame = isCachable && (scale === 1);

        if (keepsFrame) {
            const same = this.getFrameBySignature(signature, cacheKey);

            if (same) return this.showCachedImage(same, croppedTop);
        }

        this.disposeCroppedTopImage();

        this._topCropY = (topY === avatarCanvas.height) ? 0 : Math.max(0, Math.min((avatarCanvas.height - 1), topY));

        // A frame that is kept is drawn once, straight into the texture it is kept in, and shown
        // from there - what the next request for it gets anyway.
        const cachedImage = keepsFrame ? TexturePool.createRenderTexture(avatarCanvas.width, avatarCanvas.height) : undefined;

        if (cachedImage) {
            if (this._image && !this._isCachedImage) TexturePool.releaseTexture(this._image);

            this._image = cachedImage;
            this._isCachedImage = true;
        } else if (this._isCachedImage || !this._image || this._image.width !== avatarCanvas.width || this._image.height !== avatarCanvas.height) {
            if (this._image && !this._isCachedImage) TexturePool.releaseTexture(this._image);

            this._image = TexturePool.createRenderTexture(avatarCanvas.width, avatarCanvas.height);
            this._isCachedImage = false;
        }

        if (!this._image) return undefined;

        TextureUtils.getRenderer().render({
            target: this._image,
            container,
            clear: true,
        });

        this._changes = false;

        // What was drawn, for a hit test to rebuild its alpha from without reading the GPU back.
        this._hitAlpha.capture(container);

        if (cachedImage) {
            // Its own copy: `_hitAlpha` is captured again for whatever is drawn next.
            AvatarImage.provideHitAlpha(cachedImage, this._hitAlpha.clone(), 1);

            if (cacheKey) {
                this.cacheFullImage(cacheKey, cachedImage, this._topCropY);

                const entry = this.getFullImage(cacheKey);

                if (entry) this._fullImageBySignature.set(signature, entry);
            } else {
                this.keepSignatureFrame(signature, { texture: cachedImage, topCropY: this._topCropY });
            }
        } else {
            // Drawn again in place (a part not ready yet, a reduced image): the last frame's alpha is stale.
            ExtendedSprite.removeHitmap(this._image.source);
            AvatarImage.provideHitAlpha(this._image, this._hitAlpha, 1);

            if (cacheKey && isCachable) {
                const imageClone = TexturePool.createRenderTexture(avatarCanvas.width, avatarCanvas.height);

                if (imageClone) {
                    TextureUtils.getRenderer().render({
                        target: imageClone,
                        container,
                        clear: true,
                    });

                    AvatarImage.provideHitAlpha(imageClone, this._hitAlpha.clone(), 1);
                    this.cacheFullImage(cacheKey, imageClone, this._topCropY);
                }
            }
        }

        if (scale !== 1) {
            const reduced = TextureUtils.createReducedTexture(this._image, scale);

            if (reduced) {
                TexturePool.releaseTexture(this._image);

                this._image = reduced;
                this._topCropY = Math.max(0, Math.min((reduced.height - 1), Math.round(this._topCropY * scale)));

                AvatarImage.provideHitAlpha(reduced, this._hitAlpha, scale);
            }
        }

        return croppedTop ? this.getCroppedTopImage() : this._image;
    }

    /** The same pixels as `_image`, framed from the first row the figure occupies (the room sprite's texture). */
    private getCroppedTopImage(): Texture | undefined {
        if (!this._image) return undefined;

        if (this._topCropY <= 0) return this._image;

        const height = Math.max(1, (this._image.height - this._topCropY));

        if (!this._croppedTopImage || this._croppedTopImage.source !== this._image.source || this._croppedTopImage.width !== this._image.width || this._croppedTopImage.height !== height) {
            this.disposeCroppedTopImage();

            this._croppedTopImage = new Texture({
                source: this._image.source,
                frame: new Rectangle(0, this._topCropY, this._image.width, height),
            });
        }

        return this._croppedTopImage;
    }

    protected disposeCroppedTopImage(): void {
        if (!this._croppedTopImage) return;

        // a view over `_image`: only the view goes, never the pixels
        this._croppedTopImage.destroy(false);
        this._croppedTopImage = undefined;
    }

    public getHeadRegPoints(_setType: AvatarSetType): Point {
        const container = this._cache.getImageContainer(AvatarBodyPartType.Head, this._frameCounter);

        if (!container) return new Point(0, 0);

        return new Point(container.regPoint.x, container.regPoint.y);
    }

    public getFaceOffset(_setType: AvatarSetType): Point {
        const container = this._cache.getImageContainer(AvatarBodyPartType.Head, this._frameCounter);

        if (!container?.faceOffset) return new Point(0, 0);

        return new Point(container.faceOffset.x, container.faceOffset.y);
    }

    public getCroppedImage(setType: AvatarSetType, hightlight: boolean, scale: number = 1): RenderTexture | undefined {
        if (!this._mainAction?.definition) return undefined;

        if (!this._actionsSorted) this.endActionAppends();

        const avatarCanvas = this._structure.getCanvas(this._scale, this._mainAction.definition.geometryType);

        if (!avatarCanvas) return undefined;

        const container = this.buildSetContainer(setType, avatarCanvas.offset, avatarCanvas.regPoint);
        const bounds = this.measureSetContainer(container);

        if ((bounds.width <= 0) || (bounds.height <= 0)) return undefined;

        const fullWidth = Math.max(1, Math.ceil(bounds.width));
        const fullHeight = Math.max(1, Math.ceil(bounds.height));
        const fullTexture = TexturePool.createRenderTexture(fullWidth, fullHeight);

        if (!fullTexture) return undefined;

        container.position.set(-bounds.x, -bounds.y);

        TextureUtils.getRenderer().render({
            target: fullTexture,
            container,
            clear: true,
        });

        if (scale === 1) return fullTexture;

        // Flash drew the reduced copy with `smoothing = true` and then sharpened it - a plain
        // nearest-neighbour half-size render drops every other row of a pixel-art head.
        const texture = TextureUtils.createReducedTexture(fullTexture, scale);

        TexturePool.releaseTexture(fullTexture);

        return texture;
    }

    /** Where a set container's parts draw, in the avatar canvas's pixels. */
    private measureSetContainer(container: Container): Rectangle {
        // The Flash `getCroppedImage` blitted every part of the set onto the avatar canvas, then
        // copied out the union of the parts' bounds - a head set comes back as just the head,
        // not the head floating at the top of a full-body canvas. Only the drawn sprites count:
        // every part container also holds a `Texture.EMPTY` placeholder sized to the part's
        // full union box, which can reach far outside the canvas (a layer with a large negative
        // offset) and would otherwise push the head into a corner of the crop.
        const placeholders: Sprite[] = [];

        const hidePlaceholders = (node: Container) => {
            for (const child of node.children) {
                if ((child instanceof Sprite) && (child.texture === Texture.EMPTY)) {
                    child.measurable = false;
                    placeholders.push(child);
                }

                hidePlaceholders(child);
            }
        };

        hidePlaceholders(container);

        const bounds = container.getLocalBounds().rectangle.clone();

        for (const placeholder of placeholders) placeholder.measurable = true;

        return bounds;
    }

    public getDrawnBounds(setType: AvatarSetType): Rectangle | undefined {
        if (!this._mainAction?.definition) return undefined;

        if (!this._actionsSorted) this.endActionAppends();

        const avatarCanvas = this._structure.getCanvas(this._scale, this._mainAction.definition.geometryType);

        if (!avatarCanvas) return undefined;

        const bounds = this.measureSetContainer(this.buildSetContainer(setType, avatarCanvas.offset, avatarCanvas.regPoint));

        // What reaches outside the canvas is not in the image.
        const left = Math.max(0, Math.floor(bounds.left));
        const top = Math.max(0, Math.floor(bounds.top));
        const right = Math.min(avatarCanvas.width, Math.ceil(bounds.right));
        const bottom = Math.min(avatarCanvas.height, Math.ceil(bounds.bottom));

        return ((right > left) && (bottom > top)) ? new Rectangle(left, top, right - left, bottom - top) : undefined;
    }

    public getCanvasSize(): { width: number; height: number } | undefined {
        if (!this._mainAction?.definition) return undefined;

        const avatarCanvas = this._structure.getCanvas(this._scale, this._mainAction.definition.geometryType);

        return avatarCanvas ? { width: avatarCanvas.width, height: avatarCanvas.height } : undefined;
    }

    public getEffectOffsetY(includeAvatarSprite: boolean): number {
        const animation = (this._effectAnimationId !== undefined) ? this._structure.getAnimation(this._effectAnimationId) : undefined;

        if (!animation) return 0;

        const offsetY = animation.getAverageOffsetY(this._cache.getBodyPartCache(AvatarBodyPartType.Head).action, this._mainDirection, includeAvatarSprite);

        return (this._scale === AvatarScaleType.Large) ? offsetY : (offsetY / 2);
    }

    public async getCroppedImageAsync(setType: AvatarSetType, hightlight: boolean, _scale: number = 1): Promise<ImageLike | undefined> {
        const texture = this.renderSetToCanvasTexture(setType);

        if (!texture) return undefined;

        const image = await TextureUtils.generateImage(texture);

        TexturePool.releaseTexture(texture);

        return image;
    }

    public async getCroppedBase64Async(setType: AvatarSetType, hightlight: boolean, _scale: number = 1): Promise<string | undefined> {
        const texture = this.renderSetToCanvasTexture(setType);

        if (!texture) return undefined;

        const sprite = new Sprite(texture);
        const base64 = await TextureUtils.getRenderer().extract.base64(sprite);

        sprite.destroy();
        TexturePool.releaseTexture(texture);

        return base64;
    }

    /** The set's parts laid out on the avatar canvas, with the effect's image filter applied. */
    private buildSetContainer(setType: AvatarSetType, canvasOffset: PointData, canvasRegPoint: PointData): Container {
        const parts = this.getBodyParts(setType, this._mainAction.definition!.geometryType, this._mainDirection);
        const container = this.beginSetContainer();

        for (let i = parts.length - 1; i >= 0; i--) {
            const part = this._cache.getImageContainer(parts[i], this._frameCounter);

            if (!part || !part.image) continue;

            // `regPoint` is already a copy.
            const point = part.regPoint;

            point.x += canvasOffset.x;
            point.y += canvasOffset.y;

            point.x += canvasRegPoint.x;
            point.y += canvasRegPoint.y;

            this.addSetPart(container, part.image, point.x, point.y);
        }

        this.endSetContainer(container);

        return container;
    }

    /** Empties the reused set tree for a new layout: no parts, at the origin. */
    private beginSetContainer(): Container {
        const container = (this._setContainer ??= new Container());

        if (container.children.length) container.removeChildren();

        container.position.set(0, 0);

        this._setPartCount = 0;

        return container;
    }

    /** Adds a part image at its canvas position, in the next pooled part container. */
    private addSetPart(container: Container, image: Container, x: number, y: number): void {
        let partContainer = this._setPartContainers[this._setPartCount];

        if (!partContainer) {
            partContainer = new Container();

            this._setPartContainers[this._setPartCount] = partContainer;
        }

        this._setPartCount++;

        if ((partContainer.children.length !== 1) || (partContainer.children[0] !== image)) {
            if (partContainer.children.length) partContainer.removeChildren();

            partContainer.addChild(image);
        }

        partContainer.position.set(x, y);

        container.addChild(partContainer);
    }

    /** The effect's image filter on the whole set, set only when it changes (Pixi copies the list on every write). */
    private endSetContainer(container: Container): void {
        const imageFilter = this._avatarSpriteData?.imageFilter;

        if (imageFilter === this._setImageFilter) return;

        this._setImageFilter = imageFilter;

        container.filters = imageFilter ? [ imageFilter ] : [];
    }

    private renderSetToCanvasTexture(setType: AvatarSetType): RenderTexture | undefined {
        if (!this._mainAction?.definition) return undefined;

        if (!this._actionsSorted) this.endActionAppends();

        const avatarCanvas = this._structure.getCanvas(this._scale, this._mainAction.definition.geometryType);

        if (!avatarCanvas) return undefined;

        const container = this.buildSetContainer(setType, avatarCanvas.offset, avatarCanvas.regPoint);
        const texture = TexturePool.createRenderTexture(avatarCanvas.width, avatarCanvas.height);

        if (!texture) return undefined;

        TextureUtils.getRenderer().render({
            target: texture,
            container,
            clear: true,
        });

        return texture;
    }

    public initActionAppends(): void {
        this._actions = [];
        this._actionsSorted = false;
        this._currentActionsString = '';
        this._useFullImageCache = false;
    }

    public endActionAppends(): void {
        if (!this.sortActions()) return;

        for (const action of this._sortedActions) {
            if (action.type !== AvatarActionStateType.Effect || !this._effectManager) continue;

            const effectId = parseInt(action.actionParameter);

            if (!this._effectManager.isAvatarEffectReady(effectId)) this._effectManager.downloadAvatarEffect(effectId, this);
        }

        this.resetActions();
        this.setActionsToParts();
    }

    public appendAction(action: AvatarActionStateType, ..._args: (AvatarActionStateType | number | string)[]): boolean {
        const parameter = (_args.length > 0 && _args[0] !== undefined) ? _args[0].toString() : '';

        this._actionsSorted = false;

        switch (action) {
            case AvatarActionStateType.Posture: {
                switch (parameter as AvatarActionStateType) {
                    case AvatarActionStateType.Lay:
                        this.setDirection(AvatarSetType.Full, this._mainDirection === 0 ? 4 : 2);
                    // falls through, as Flash's does
                    case AvatarActionStateType.Walk:
                    case AvatarActionStateType.Stand:
                    case AvatarActionStateType.Sit:
                        this._useFullImageCache = true;
                        this.addActionData(parameter as AvatarActionStateType);
                        break;
                    case AvatarActionStateType.Swim:
                    case AvatarActionStateType.Float:
                    case AvatarActionStateType.SnowwarRun:
                    case AvatarActionStateType.SnowwarDieFront:
                    case AvatarActionStateType.SnowwarDieBack:
                    case AvatarActionStateType.SnowwarPick:
                    case AvatarActionStateType.SnowwarThrow:
                        this._useFullImageCache = false;
                        this.addActionData(parameter as AvatarActionStateType);
                        break;
                }

                break;
            }
            case AvatarActionStateType.Gesture: {
                switch (parameter as AvatarActionStateType) {
                    case AvatarActionStateType.Angry:
                    case AvatarActionStateType.Sad:
                    case AvatarActionStateType.Smile:
                    case AvatarActionStateType.Surprised:
                        this.addActionData(parameter as AvatarActionStateType);
                        break;
                }

                break;
            }
            case AvatarActionStateType.Effect:
                if (parameter === '33' || parameter === '34' || parameter === '35' || parameter === '36' || parameter === '38' || parameter === '39') this._useFullImageCache = true;
            // falls through, as Flash's does
            case AvatarActionStateType.Dance:
            case AvatarActionStateType.Talk:
            case AvatarActionStateType.Wave:
            case AvatarActionStateType.Sleep:
            case AvatarActionStateType.Sign:
            case AvatarActionStateType.Respect:
            case AvatarActionStateType.BlowAKiss:
            case AvatarActionStateType.Expression67:
            case AvatarActionStateType.Laugh:
            case AvatarActionStateType.Cry:
            case AvatarActionStateType.Idle:
            case AvatarActionStateType.SnowboardOllie:
            case AvatarActionStateType.Snowboard360:
            case AvatarActionStateType.RideJump:
                this.addActionData(action, parameter);
                break;
            case AvatarActionStateType.CarryObject:
            case AvatarActionStateType.UseObject: {
                // the item id maps to the asset id through the action's params
                const definition = this._structure.getActionDefinitionWithState(action);

                this.addActionData(action, definition ? definition.getParameterValue(parameter) : parameter);
                break;
            }
        }

        return true;
    }

    /*
     * The placeholder and blocked images' `appendAction`: only the plain postures go through
     * the full path, a handful of overlays are added raw (no item-id mapping - the stand-in
     * figure has no such parts) and everything else is ignored.
     */
    protected appendRestrictedAction(action: AvatarActionStateType, args: (AvatarActionStateType | number | string)[]): boolean {
        const parameter = (args.length > 0 && args[0] !== undefined) ? args[0].toString() : '';

        switch (action) {
            case AvatarActionStateType.Posture: {
                switch (parameter as AvatarActionStateType) {
                    case AvatarActionStateType.Lay:
                    case AvatarActionStateType.Walk:
                    case AvatarActionStateType.Stand:
                    case AvatarActionStateType.Swim:
                    case AvatarActionStateType.Float:
                    case AvatarActionStateType.Sit:
                        AvatarImage.prototype.appendAction.call(this, action, ...args);
                        break;
                }

                break;
            }
            case AvatarActionStateType.Effect:
            case AvatarActionStateType.Dance:
            case AvatarActionStateType.Wave:
            case AvatarActionStateType.Sign:
            case AvatarActionStateType.CarryObject:
            case AvatarActionStateType.UseObject:
            case AvatarActionStateType.BlowAKiss:
            case AvatarActionStateType.Expression67:
                this.addActionData(action, parameter);
                break;
        }

        return true;
    }

    protected addActionData(type: AvatarActionStateType, parameter: string = ''): void {
        if (!this._actions) this._actions = [];

        for (const action of this._actions) if (action.type === type && action.actionParameter === parameter) return;

        let startFrame = this._frameCounter;

        // re-appending the running effect keeps its original start frame, so its animation does not restart
        if (type === AvatarActionStateType.Effect && parameter === this._effectIdInUse.toString() && this._effectAnimationId !== undefined) startFrame = this._effectAnimationStartFrame;

        this._actions.push(new ActiveActionData(type, parameter, startFrame));
    }

    public disposeInactiveActionCache(): void {
        this._cache?.disposeInactiveActions();
    }

    public getTotalFrameCount(): number {
        let frameCount = this._animationFrameCount;

        for (const action of this._sortedActions) {
            if (!action?.definition) continue;

            const animation = this._structure.animationManager.getAnimation(`${action.definition.state}.${action.actionParameter}`);

            if (!animation) continue;

            frameCount = Math.max(frameCount, animation.frameCount(action.overridingAction));
        }

        return frameCount;
    }

    public getFigure(): IAvatarFigureContainer {
        return this._figure;
    }

    /** The effect the image draws, or -1; `AvatarRenderManager.purgeAssets` keeps its libraries. */
    public get effectIdInUse(): number {
        return this._effectIdInUse;
    }

    public getScale(): AvatarScaleType {
        return this._scale;
    }

    public getPartColor(partType: AvatarFigurePartType): IPartColor | undefined {
        return this._structure.getPartColor(this._figure, partType);
    }

    public getSprites(): ISpriteDataContainer[] {
        return this._sprites;
    }

    /** Flash `getServerRenderData`: the whole figure's parts, collected now, for the camera's server render. */
    public getServerRenderData(): RoomObjectSpriteData[] {
        this.getAvatarPartsForCamera(AvatarSetType.Full);

        return this._cache.getServerRenderData();
    }

    /** Flash `getAvatarPartsForCamera`: every body part of the set, the nearest last, into the cache's server render data. */
    private getAvatarPartsForCamera(setType: AvatarSetType): void {
        if (!this._mainAction?.definition) return;

        if (!this._structure.getCanvas(this._scale, this._mainAction.definition.geometryType)) return;

        const parts = this.getBodyParts(setType, this._mainAction.definition.geometryType, this._mainDirection);

        for (let i = parts.length - 1; i >= 0; i--) this._cache.getImageContainer(parts[i], this._frameCounter, true);
    }

    public getCanvasOffsets(): number[] {
        return this._canvasOffsets;
    }

    public getAsset(name: string): IGraphicAsset | undefined {
        return this._assets.getAsset(name);
    }

    public getDirection(): number {
        return this._mainDirection;
    }

    public isAnimating(): boolean {
        return (this._isAnimating) || (this._animationFrameCount > 1);
    }

    public isPlaceholder(): boolean {
        return false;
    }

    public isBlocked(): boolean {
        return false;
    }

    public forceActionUpdate(): void {
        this._lastActionsString = '';
    }

    public resetEffect(effect: number): void {
        if (effect === this._effectIdInUse) {
            this.resetActions();
            this.setActionsToParts();

            this._animationHasResetOnToggle = true;
            this._changes = true;

            if (this._effectListener) this._effectListener.resetEffect(effect);
        }
    }

    public get animationHasResetOnToggle(): boolean {
        return this._animationHasResetOnToggle;
    }

    public get mainAction(): IActiveActionData {
        return this._mainAction;
    }

    public get avatarSpriteData(): IAvatarDataContainer | undefined {
        return this._avatarSpriteData;
    }

    public get disposed(): boolean {
        return this._disposed;
    }

    /** Lets the hit test build `image`'s alpha from `hitAlpha`, drawn `scale` times the canvas size. */
    private static provideHitAlpha(image: Texture, hitAlpha: AvatarHitAlpha, scale: number): void {
        const source = image.source;

        ExtendedSprite.setAlphaProvider(source, () => hitAlpha.compose(source.pixelWidth, source.pixelHeight, scale * source.resolution));
    }

    protected getFullImage(key: string): AvatarImageCachedFullImage | undefined {
        return this._fullImageCache.get(key);
    }

    protected cacheFullImage(key: string, texture: RenderTexture, topCropY: number): void {
        const existing = this._fullImageCache.get(key);

        if (existing) {
            this._fullImageCache.delete(key);

            // Released only once no other key shows the same frame.
            if (![ ...this._fullImageCache.values() ].includes(existing)) {
                for (const [ signature, image ] of this._fullImageBySignature) if (image === existing) this._fullImageBySignature.delete(signature);

                TexturePool.releaseTexture(existing.texture);
            }
        }

        this._fullImageCache.set(key, { texture, topCropY });
    }

    protected disposeFullImageCache(): void {
        // A texture several keys share (`_fullImageBySignature`) goes back to the pool once.
        for (const image of new Set(this._fullImageCache.values())) TexturePool.releaseTexture(image.texture);

        this._fullImageCache.clear();
        this._fullImageBySignature.clear();
    }

    /** Shows a frame a cache owns; an image `_image` owned (drawn in place) goes back to the pool. */
    private showCachedImage(image: AvatarImageCachedFullImage, croppedTop: boolean): Texture | undefined {
        if (this._image && !this._isCachedImage && (this._image !== image.texture)) TexturePool.releaseTexture(this._image);

        this._image = image.texture;
        this._isCachedImage = true;
        this._topCropY = Math.max(0, image.topCropY);
        this._changes = false;

        return croppedTop ? this.getCroppedTopImage() : this._image;
    }

    /**
     * The frame already drawn from the same parts, if any: one the full image cache keeps (now
     * under `cacheKey` too), or a key-less frame - which a key takes over rather than drawing its
     * own copy, and which otherwise becomes the most recently shown.
     */
    private getFrameBySignature(signature: string, cacheKey: string | undefined): AvatarImageCachedFullImage | undefined {
        const keyed = this._fullImageBySignature.get(signature);

        if (keyed && !keyed.texture.destroyed) {
            if (cacheKey) this._fullImageCache.set(cacheKey, keyed);

            return keyed;
        }

        const frame = this._signatureFrames.get(signature);

        if (!frame || frame.texture.destroyed) return undefined;

        // Last in the map's order is the most recently shown.
        this._signatureFrames.delete(signature);

        if (!cacheKey) {
            this._signatureFrames.set(signature, frame);

            return frame;
        }

        this.cacheFullImage(cacheKey, frame.texture, frame.topCropY);

        const entry = this.getFullImage(cacheKey);

        if (entry) this._fullImageBySignature.set(signature, entry);

        return frame;
    }

    /** Keeps a key-less frame just drawn (and shown); the least recently shown past the bound goes back to the pool. */
    private keepSignatureFrame(signature: string, image: AvatarImageCachedFullImage): void {
        this._signatureFrames.set(signature, image);

        // The frame just added is last, so the one let go is never the frame shown.
        for (const [ oldest, frame ] of this._signatureFrames) {
            if (this._signatureFrames.size <= AvatarImage.MAX_SIGNATURE_FRAMES) break;

            this._signatureFrames.delete(oldest);
            TexturePool.releaseTexture(frame.texture);
        }
    }

    /** Beside `disposeFullImageCache`, which an image sharing its full image cache overrides: the key-less frames are always this image's own. */
    private disposeSignatureFrames(): void {
        for (const frame of this._signatureFrames.values()) TexturePool.releaseTexture(frame.texture);

        this._signatureFrames.clear();
    }

    /**
     * What a part image draws - each sprite's texture, placement, tint and alpha - read once per
     * part image, which is not changed once built. Part images are built per frame number even
     * where every frame draws the same assets (the idle cycle's body), so they are compared by this.
     */
    private static partSignature(image: Container): string {
        let signature = AvatarImage._partSignatures.get(image);

        if (signature !== undefined) return signature;

        signature = '';

        const walk = (node: Container) => {
            if (!node.visible) return;

            node.updateLocalTransform();

            if ((node instanceof Sprite) && (node.texture !== Texture.EMPTY)) {
                const { a, b, c, d, tx, ty } = node.localTransform;

                signature += `${AvatarImage.objectId(node.texture)}:${a},${b},${c},${d},${tx},${ty},${node.tint},${node.alpha},${node.blendMode};`;
            }

            for (const child of node.children) walk(child);
        };

        image.updateLocalTransform();
        signature += `${image.scale.x},${image.scale.y},${image.x},${image.y}/`;

        for (const child of image.children) walk(child);

        AvatarImage._partSignatures.set(image, signature);

        return signature;
    }

    /** A number for an object, the same every time it is asked: what a frame's signature names its parts by. */
    private static objectId(object: object | undefined): number {
        if (!object) return 0;

        let id = AvatarImage._objectIds.get(object);

        if (id === undefined) {
            id = AvatarImage._nextObjectId++;
            AvatarImage._objectIds.set(object, id);
        }

        return id;
    }

    private resetActions(): boolean {
        this._animationHasResetOnToggle = false;
        this._isAnimating = false;
        this._sprites = [];
        this._avatarSpriteData = undefined;
        this._directionOffset = 0;
        this._effectAnimationId = undefined;
        this._effectAnimationStartFrame = 0;
        this._structure.removeDynamicItems(this);
        this._mainAction = this._defaultAction;
        this._mainAction.definition = this._defaultAction.definition;
        this.resetBodyPartCache(this._defaultAction);

        return true;
    }

    private isHeadTurnPreventedByAction(): boolean {
        if (this._sortedActions) for (const action of this._sortedActions) {
            if (!(action.type === AvatarActionStateType.Sleep && this._mainAction.type !== AvatarActionStateType.Lay) && this._structure.getActionDefinitionWithState(action.type)?.getPreventHeadTurn(action.actionParameter)) return true;
        }

        return false;
    }

    private sortActions(): boolean {
        let effectChanged: boolean = false;
        let hasEffect: boolean = false;
        let sorted: boolean = false;

        this._currentActionsString = '';
        this._sortedActions = this._structure.sortActions(this._actions);
        this._animationFrameCount = this._structure.maxFrames(this._sortedActions);

        if (!this._sortedActions) {
            this._canvasOffsets = [ 0, 0, 0 ];

            if (this._lastActionsString !== '') {
                sorted = true;

                this._lastActionsString = '';
            }
        } else {
            this._canvasOffsets = this._structure.getCanvasOffsets(this._sortedActions, this._scale, this._mainDirection);

            for (const action of this._sortedActions) {
                this._currentActionsString = (this._currentActionsString + action.type + action.actionParameter);

                if (action.type === AvatarActionStateType.Effect) {
                    const effectId = parseInt(action.actionParameter);

                    if (this._effectIdInUse !== effectId) effectChanged = true;

                    this._effectIdInUse = effectId;

                    hasEffect = true;
                }
            }

            if (!hasEffect) {
                if (this._effectIdInUse > -1) effectChanged = true;

                this._effectIdInUse = -1;
            }

            if (effectChanged) this._cache.disposeInactiveActions(0);

            if (this._lastActionsString !== this._currentActionsString) {
                sorted = true;

                this._lastActionsString = this._currentActionsString;
            }
        }

        this._actionsSorted = true;

        return sorted;
    }

    private setActionsToParts(): void {
        if (!this._sortedActions) return;

        const time: number = GetTickerTime();
        const actionTypes: AvatarActionStateType[] = [];

        for (const action of this._sortedActions) actionTypes.push(action.type);

        for (const action of this._sortedActions) {
            if (!action?.definition?.isAnimation) continue;

            const animation = this._structure.getAnimation(action.definition.state + '.' + action.actionParameter);

            if (animation?.hasOverriddenActions()) for (const overrideActionType of animation.overriddenActionNames()) if (actionTypes.indexOf(overrideActionType) >= 0) action.overridingAction = animation.overridingAction(overrideActionType);

            if (animation && animation.resetOnToggle) this._animationHasResetOnToggle = true;
        }

        for (const action of this._sortedActions) {
            if (!action?.definition) continue;

            if (action.definition.isAnimation && action.actionParameter === '') action.actionParameter = '1';

            this.setActionToParts(action, time);

            if (!action.definition.isAnimation) continue;

            this._isAnimating = action.definition.isAnimated(action.actionParameter);

            const animation = this._structure.getAnimation(action.definition.state + '.' + action.actionParameter);

            if (!animation) continue;

            if (action.type === AvatarActionStateType.Effect) {
                this._effectAnimationId = animation.id;
                this._effectAnimationStartFrame = action.startFrame;
            }

            this._sprites = this._sprites.concat(animation.spriteData);

            if (animation.hasDirectionData() && animation.directionData) this._directionOffset = animation.directionData.offset;

            if (animation.hasAvatarData()) this._avatarSpriteData = animation.avatarData;
        }
    }

    private setActionToParts(action: IActiveActionData, time: number): void {
        if (!action?.definition?.assetPartDefinition) return;

        if (action.definition.isMain) {
            this._mainAction = action;
            this._cache.setGeometryType(action.definition.geometryType);
        }

        this._cache.setAction(action, time);
        this._changes = true;
    }

    private resetBodyPartCache(action: IActiveActionData): void {
        if (!action?.definition?.assetPartDefinition) return;

        if (action.definition.isMain) {
            this._mainAction = action;
            this._cache.setGeometryType(action.definition.geometryType);
        }

        this._cache.resetBodyPartCache(action);
        this._changes = true;
    }

    private getBodyParts(setType: AvatarSetType, geometryType: AvatarGeometryType, direction: number): AvatarBodyPartType[] {
        if (setType !== this._cachedBodyPartsAvatarSet || geometryType !== this._cachedBodyPartsGeometryType || direction !== this._cachedBodyPartsDirection) {
            this._cachedBodyPartsDirection = direction;
            this._cachedBodyPartsGeometryType = geometryType;
            this._cachedBodyPartsAvatarSet = setType;
            this._cachedBodyParts = this._structure.getBodyParts(setType, geometryType, direction);
        }

        return this._cachedBodyParts;
    }

    /*
     * A key for the finished figure when it is worth keeping: a single plain action with the
     * head facing the body (idle postures loop over 8 frames, others over 4), or one of the
     * static / head-turning effects (33-36 render once, 38-39 loop over 11 frames).
     */
    private getFullImageCacheKey(): string | undefined {
        if (!this._useFullImageCache) return undefined;

        if (this._sortedActions.length === 1 && this._mainDirection === this._headDirection) {
            const isIdle = AvatarImage.IDLE_ACTION_STRINGS.includes(this._currentActionsString);
            const frame = this._frameCounter % (isIdle ? AvatarImage.MAX_IDLE_FRAMES : AvatarImage.MAX_OTHER_FRAMES);

            return `${this._mainDirection}${this._currentActionsString}${frame}`;
        }

        if (this._sortedActions.length === 2) for (const action of this._sortedActions) {
            if (action.type !== AvatarActionStateType.Effect) continue;

            const parameter = action.actionParameter;

            if (parameter === '33' || parameter === '34' || parameter === '35' || parameter === '36') return `${this._mainDirection}${this._currentActionsString}0`;

            if (parameter === '38' || parameter === '39') return `${this._mainDirection}_${this._headDirection}${this._currentActionsString}${this._frameCounter % 11}`;
        }

        return undefined;
    }
}
