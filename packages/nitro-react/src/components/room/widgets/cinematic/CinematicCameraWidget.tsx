import { useShownCinematicCamera } from '#base/cinematic/cinematicSession';
import { CinematicCameraView } from '#base/views/room-widgets/cinematic/CinematicCameraView';

/** What the wired cinematic camera lays over the room, under the rest of the room's UI; nothing while it has nothing to show. */
export const CinematicCameraWidget = () => {
    const camera = useShownCinematicCamera();

    return camera && <CinematicCameraView camera={camera} />;
};
