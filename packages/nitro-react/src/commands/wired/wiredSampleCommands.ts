/**
 * The sample a wired dialog offers (build 140's `HabboSoundManagerFlash10.unk_8d969a`): heard at the
 * wired volume when it is picked, in no room. The next one stops it, and so does sample 0, which the
 * dialog asks for when its pack changes or it closes.
 */
import { GetSoundManager } from '#base/sound';

export const previewWiredSample = (sampleId: number): void => {
    GetSoundManager().wiredSamplePlayer.playPreview(sampleId);
};
