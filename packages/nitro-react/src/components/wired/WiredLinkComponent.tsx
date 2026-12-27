/** Mounts the WIRED Link window and the connections view it opens over it (`WiredLinkController`). */
import { useWiredStore } from '#base/context/wired';
import { WiredLinkConnectionsView } from '#base/views/wired-link/WiredLinkConnectionsView';
import { WiredLinkView } from '#base/views/wired-link/WiredLinkView';

export const WiredLinkComponent = () => {
    const visible = useWiredStore(x => x.linkVisible && (x.linkFurniId !== 0));
    const connections = useWiredStore(x => x.linkConnections);

    return (
        <>
            {visible && <WiredLinkView />}
            {visible && connections && <WiredLinkConnectionsView view={connections} />}
        </>
    );
};
