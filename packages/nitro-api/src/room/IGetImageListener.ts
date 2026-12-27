import { ImageLike, Texture } from 'pixi.js';

export interface IGetImageListener {
    imageReady(result: ImageLike): void;
    imageFailed(): void;
    /**
     * Preferred over `imageReady` when implemented: Pixi draws the texture directly, with no GPU
     * read-back into a base64 `<img>`. The listener owns the texture and must destroy it.
     */
    textureReady?(texture: Texture): void;
}
