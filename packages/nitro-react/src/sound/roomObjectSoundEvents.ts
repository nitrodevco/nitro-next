import { RoomObjectEvent, RoomObjectPlaySoundIdEvent, RoomObjectSamplePlaybackEvent } from '@nitrodevco/nitro-api';

import { GetSoundManager } from './HabboSoundManager';

/** A play sound event is a furniture action event too, so test this first. */
export const isRoomObjectSoundEvent = (event: RoomObjectEvent): event is RoomObjectSamplePlaybackEvent | RoomObjectPlaySoundIdEvent =>
    (event instanceof RoomObjectSamplePlaybackEvent) || (event instanceof RoomObjectPlaySoundIdEvent);

/**
 * Hands a furniture logic's sound request to the sound manager. Sound blocks send sample events; the
 * cuckoo clock plays `FURNITURE_cuckoo_clock` at a pitch its height gives.
 */
export const handleRoomObjectSoundEvent = (event: RoomObjectSamplePlaybackEvent | RoomObjectPlaySoundIdEvent): void => {
    const soundManager = GetSoundManager();

    if (event instanceof RoomObjectPlaySoundIdEvent) {
        switch (event.type) {
            case RoomObjectPlaySoundIdEvent.PLAY_SOUND:
                soundManager.playSound(event.soundId);
                return;
            case RoomObjectPlaySoundIdEvent.PLAY_SOUND_AT_PITCH:
                soundManager.playSoundAtPitch(event.soundId, event.pitch);
                return;
        }

        return;
    }

    const furni = soundManager.furniSamplePlaybackManager;

    switch (event.type) {
        case RoomObjectSamplePlaybackEvent.ROOM_OBJECT_INITIALIZED:
            furni.onRoomObjectInitialized(event.objectId, event.sampleId, event.pitch);
            return;
        case RoomObjectSamplePlaybackEvent.ROOM_OBJECT_DISPOSED:
            furni.onRoomObjectDisposed(event.objectId);
            return;
        case RoomObjectSamplePlaybackEvent.PLAY_SAMPLE:
            furni.onRoomObjectPlaySample(event.objectId);
            return;
        case RoomObjectSamplePlaybackEvent.CHANGE_PITCH:
            furni.onRoomObjectChangeSamplePitch(event.objectId, event.pitch);
            return;
    }
};
