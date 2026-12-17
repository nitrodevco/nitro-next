import { IActiveActionData } from '../actions';
import { AvatarActionStateType, AvatarBodyPartType, AvatarFigurePartType } from '../enum';
import { IAddDataContainer } from './IAddDataContainer';
import { IAnimationLayerData } from './IAnimationLayerData';
import { IAvatarDataContainer } from './IAvatarDataContainer';
import { IDirectionDataContainer } from './IDirectionDataContainer';
import { ISpriteDataContainer } from './ISpriteDataContainer';

export interface IAnimation {
    frameCount(name?: string): number;
    hasOverriddenActions(): boolean;
    overriddenActionNames(): AvatarActionStateType[];
    overridingAction(name: string): string | undefined;
    getAnimatedBodyPartIds(frameCount: number, name?: string): AvatarBodyPartType[];
    getLayerData(frameCount: number, spriteId: string, name?: string): IAnimationLayerData | undefined;
    getAddData(id: string): IAddDataContainer | undefined;
    /** Build 140's `Animation.unk_e767e2`: the animation's average vertical offset of an avatar's head. */
    getAverageOffsetY(headAction: IActiveActionData | undefined, direction: number, includeAvatarSprite: boolean): number;
    hasAvatarData(): boolean;
    hasDirectionData(): boolean;
    hasAddData(): boolean;
    readonly id: string;
    readonly spriteData: ISpriteDataContainer[];
    readonly avatarData: IAvatarDataContainer | undefined;
    readonly directionData: IDirectionDataContainer | undefined;
    readonly removeData: AvatarFigurePartType[];
    readonly addData: IAddDataContainer[];
    readonly resetOnToggle: boolean;
}
