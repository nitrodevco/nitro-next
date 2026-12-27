/**
 * The WIRED Link window (`WiredLinkController`) and the state of its two views: the link view
 * (`wired_link_view_xml`) and one network's connected rooms (`wired_link_connections_view_xml`).
 *
 * The window belongs to one Link furni (`linkFurniId`) the user owns; `linkFurniId` 0 means no
 * window. Network ids are strings and `"0"` is no network.
 */
import type { WiredLinkConnectionType, WiredLinkNetworkType } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

/** The operation a result answers. */
export const WIRED_LINK_OPERATION_SAVE = 1;
export const WIRED_LINK_OPERATION_CREATE = 2;
export const WIRED_LINK_OPERATION_RENAME = 3;
export const WIRED_LINK_OPERATION_DELETE = 4;
export const WIRED_LINK_OPERATION_CONNECTIONS = 5;

/** No network. */
export const WIRED_LINK_NO_NETWORK = '0';

/** The frame ids, which are also what brings each window to the front. */
export const WIRED_LINK_FRAME_ID = 'wired_link';
export const WIRED_LINK_CONNECTIONS_FRAME_ID = 'wired_link_connections';

/** While the connections view is up. */
export interface WiredLinkConnectionsState {
    networkId: string;
    /** The name the caption shows. */
    networkName: string;
    /** The name field's text. */
    nameInput: string;
    connections: WiredLinkConnectionType[];
    /** The status line, and whether it is an error rather than loading. */
    status: string;
    statusError: boolean;
}

type State = {
    linkRoomId: number;
    linkFurniId: number;
    /** The network the server says the Link is connected to. */
    linkSelectedNetworkId: string;
    /** The network the last save asked for. */
    linkSavedNetworkId: string;
    linkReceiveLocal: boolean;
    linkNetworks: WiredLinkNetworkType[];
    /** The network whose connections were asked for and have not arrived. */
    linkPendingConnectionsId: string;
    linkVisible: boolean;
    /** The link view's status line. */
    linkStatus: string;
    /** The link view's network name field. */
    linkNameInput: string;
    linkConnections: WiredLinkConnectionsState | null;
};

type Actions = {
    patchWiredLink: (patch: Partial<State> | ((state: State) => Partial<State>)) => void;
};

export const WiredLinkSliceInitialState: State = {
    linkRoomId: 0,
    linkFurniId: 0,
    linkSelectedNetworkId: WIRED_LINK_NO_NETWORK,
    linkSavedNetworkId: WIRED_LINK_NO_NETWORK,
    linkReceiveLocal: false,
    linkNetworks: [],
    linkPendingConnectionsId: WIRED_LINK_NO_NETWORK,
    linkVisible: false,
    linkStatus: '',
    linkNameInput: '',
    linkConnections: null,
};

export type WiredLinkSlice = State & Actions;

export const createWiredLinkSlice: StateCreator<WiredLinkSlice, [], [], WiredLinkSlice> = set => ({
    ...WiredLinkSliceInitialState,
    patchWiredLink: patch => set(patch),
});
