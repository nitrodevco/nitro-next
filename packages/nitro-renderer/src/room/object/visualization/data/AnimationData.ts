import type {
    IAssetVisualAnimation,
    IAssetVisualAnimationLayer,
    IAssetVisualAnimationSequenceFrame,
} from '@nitrodevco/nitro-api';

import { AnimationFrame } from './AnimationFrame';
import { AnimationFrameSequenceData } from './AnimationFrameSequenceData';
import { AnimationLayerData } from './AnimationLayerData';
import { DirectionalOffsetData } from './DirectionalOffsetData';

/** Port of Flash `AnimationData` (the room's, not the avatar's). */
export class AnimationData {
    private static TRANSITION_TO_ANIMATION_OFFSET: number = 1000000;
    private static TRANSITION_FROM_ANIMATION_OFFSET: number = 2000000;

    public static DEFAULT_FRAME_NUMBER: number = 0;

    private _layers: Map<number, AnimationLayerData> = new Map();
    private _frameCount: number = -1;
    private _randomStart: boolean = false;
    private _immediateChanges: number[] = [];

    public static getTransitionToAnimationId(animationId: number): number {
        return AnimationData.TRANSITION_TO_ANIMATION_OFFSET + animationId;
    }

    public static getTransitionFromAnimationId(animationId: number): number {
        return AnimationData.TRANSITION_FROM_ANIMATION_OFFSET + animationId;
    }

    public static isTransitionToAnimation(animationId: number): boolean {
        return (
            animationId >= AnimationData.TRANSITION_TO_ANIMATION_OFFSET
            && animationId < AnimationData.TRANSITION_FROM_ANIMATION_OFFSET
        );
    }

    public static isTransitionFromAnimation(animationId: number): boolean {
        return animationId >= AnimationData.TRANSITION_FROM_ANIMATION_OFFSET;
    }

    public dispose(): void {
        for (const layer of this._layers.values()) layer?.dispose();

        this._layers.clear();

        this._immediateChanges = [];
    }

    public setImmediateChanges(animationIds: number[]): void {
        this._immediateChanges = animationIds;
    }

    public isImmediateChange(animationId: number): boolean {
        return this._immediateChanges.indexOf(animationId) >= 0 || false;
    }

    public getStartFrame(_direction: number): number {
        return !this._randomStart ? 0 : Math.random() * this._frameCount;
    }

    public initialize(animation: IAssetVisualAnimation): boolean {
        if (animation.randomStart) this._randomStart = true;

        if (animation.layers) {
            for (const layer of animation.layers) {
                const loopCount = layer.loopCount !== undefined ? layer.loopCount : 1;
                const frameRepeat = layer.frameRepeat !== undefined ? layer.frameRepeat : 1;
                const isRandom = layer.random !== undefined && layer.random !== 0 ? true : false;

                if (!this.addLayer(layer.id, loopCount, frameRepeat, isRandom, layer)) return false;
            }
        }

        return true;
    }

    private addLayer(
        layerId: number,
        loopCount: number,
        frameRepeat: number,
        isRandom: boolean,
        layer: IAssetVisualAnimationLayer,
    ): boolean {
        const layerData = new AnimationLayerData(loopCount, frameRepeat, isRandom);

        if (layer.frameSequences) {
            for (const animationSequence of layer.frameSequences) {
                const loopCount = animationSequence.loopCount ?? 1;
                const isSequenceRandom
                    = animationSequence.random !== undefined && animationSequence.random !== 0 ? true : false;

                const frame = layerData.addFrameSequence(loopCount, isSequenceRandom);

                if (!AnimationData.addFrames(frame, animationSequence.frames)) {
                    layerData.dispose();

                    return false;
                }
            }
        }

        layerData.calculateLength();

        this._layers.set(layerId, layerData);

        const frameCount: number = layerData.frameCount;

        if (frameCount > this._frameCount) this._frameCount = frameCount;

        return true;
    }

    /**
     * Reads a sequence's frames into it, ready to play; false when one is missing. On its own for
     * Nitro Studio's animation timeline, which has to show the frames the room will.
     */
    public static addFrames(sequence: AnimationFrameSequenceData, frames: IAssetVisualAnimationSequenceFrame[] | undefined): boolean {
        for (const frame of frames ?? []) {
            if (!frame) return false;

            sequence.addFrame(frame.id, frame.x ?? 0, frame.y ?? 0, frame.randomX ?? 0, frame.randomY ?? 0, AnimationData.readDirectionalOffsets(frame));
        }

        sequence.initialize();

        return true;
    }

    private static readDirectionalOffsets(frame: IAssetVisualAnimationSequenceFrame): DirectionalOffsetData | undefined {
        let directionalOffset: DirectionalOffsetData | undefined = undefined;

        if (frame && frame.offsets) {
            for (const offset of frame.offsets) {
                if (!directionalOffset) directionalOffset = new DirectionalOffsetData();

                directionalOffset.setDirection(offset.direction, offset.x ?? 0, offset.y ?? 0);
            }
        }

        return directionalOffset;
    }

    public getFrame(direction: number, layerId: number, frameCount: number): AnimationFrame | undefined {
        return this._layers.get(layerId)?.getFrame(direction, frameCount) ?? undefined;
    }

    public getFrameFromSequence(
        direction: number,
        layerId: number,
        sequenceId: number,
        offset: number,
        frameCount: number,
    ): AnimationFrame | undefined {
        return this._layers.get(layerId)?.getFrameFromSequence(direction, sequenceId, offset, frameCount);
    }
}
