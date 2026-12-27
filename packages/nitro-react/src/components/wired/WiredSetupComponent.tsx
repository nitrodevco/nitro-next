/**
 * Mounts the wired setup dialog. It is not in the window registry: it opens when the server answers
 * with one of the `WiredFurni*` packets and closes when the edit ends, so its visibility is the
 * wired store's `setup`.
 *
 * The room selection hook is mounted even while no box is edited, as a click on a user has to reach
 * the server whenever the room has a "user clicks user" trigger.
 */
import { useWiredSetup } from '#base/context/wired';
import { useWiredRoomSelectionHandler } from '#base/hooks';
import { WiredSetupView } from '#base/views/wired-setup/WiredSetupView';

export const WiredSetupComponent = () => {
    const setup = useWiredSetup();

    useWiredRoomSelectionHandler();

    if (!setup) return null;

    // A new mount per edit, as Flash closes the old frame and builds the next one.
    return (
        <WiredSetupView
            key={setup.editId}
            setup={setup}
        />
    );
};
