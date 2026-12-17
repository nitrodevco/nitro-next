import { useShownCinematicCamera } from '#base/cinematic/cinematicSession';
import { useRoomPlayTestMode, useRoomStore } from '#base/context/room';
import { useWiredStore } from '#base/context/wired';
import { CinematicSkipView } from '#base/views/room-widgets/cinematic/CinematicSkipView';

/**
 * The button that skips a cinematic sequence, over the chat (`UnknownClass_0e5e59.unk_6cfef5`): for
 * everyone when the sequence lets them, and for whoever may change the room's wired while they are not
 * trying it as a visitor.
 */
export const CinematicSkipWidget = () => {
    const camera = useShownCinematicCamera();
    const running = useRoomStore(x => x.cinematicRunning);
    const skipAllowed = useRoomStore(x => x.cinematicSkipAllowed);
    const canModifyWired = useWiredStore(x => x.wiredCanModify);
    const playTestMode = useRoomPlayTestMode();

    if (!camera || !running || !(skipAllowed || (canModifyWired && !playTestMode))) return null;

    return <CinematicSkipView camera={camera} />;
};
