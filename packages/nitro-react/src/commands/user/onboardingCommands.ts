/** The new user flow's requests (`friendbar/onBoardingHc`). */
import { AvatarGenderType } from '@nitrodevco/nitro-api';
import { ChangeUserNameComposer, CheckUserNameComposer, SelectInitialRoomComposer, UpdateFigureDataComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';

/** An empty name is not asked about. */
export const checkOnboardingName = (send: Send, name: string): boolean => {
    if (!name.length) return false;

    send(new CheckUserNameComposer({ name }));

    return true;
};

/**
 * "I'm ready": saves the look, then claims whatever the name box holds (its default text too, when
 * it was never clicked), without waiting for `ChangeUserNameResult`. `name` is left out when the
 * flow has no name step.
 */
export const submitOnboardingLook = (send: Send, figure: string, gender: AvatarGenderType, name?: string) => {
    send(new UpdateFigureDataComposer({ figure, gender }));

    if (name !== undefined) send(new ChangeUserNameComposer({ name }));
};

export const selectInitialRoom = (send: Send, roomType: string) => send(new SelectInitialRoomComposer({ roomType }));
