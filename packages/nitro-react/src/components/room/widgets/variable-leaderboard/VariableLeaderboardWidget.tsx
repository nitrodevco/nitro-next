/**
 * The room's wired leaderboard panels (`VariableLeaderboardController`). Each published leaderboard
 * is drawn over the room, without using its add-on, in a room-scaled window anchored above the
 * location its add-on names.
 *
 * While an add-on's editor sets one leaderboard's location, that one is drawn from the editor's
 * config and can be dragged, each drag step's location going back to the editor, and the others are
 * faded. A box never saved gets a dummy leaderboard instead.
 */
import { IRoom } from '@nitrodevco/nitro-api';
import { IVariableLeaderboardChoice, IVariableLeaderboardDescriptor } from '@nitrodevco/nitro-packets';
import { memo, useCallback, useState } from 'react';

import { dragLeaderboardLocation, moveLeaderboardPage, openProfile, selectLeaderboardVariable } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useRoom } from '#base/context/room';
import { leaderboardPageCount, leaderboardPageRows, leaderboardPageSize, useWiredStore, VariableLeaderboardLocationEdit, VariableLeaderboardOverlay } from '#base/context/wired';
import { useClock } from '#base/hooks';
import { VariableLeaderboardBodyState, VariableLeaderboardView } from '#base/views/room-widgets/variable-leaderboard/VariableLeaderboardView';
import { suggestLeaderboardDisplayName, VARIABLE_LEADERBOARD_NULL_VARIABLE_ID, VariableLeaderboardLocation } from '#base/wired';

import { ScaledRoomOverlay } from '../../overlay';
import { placeLeaderboardWindow, unprojectLeaderboardWindow } from './VariableLeaderboardLocationProjector';

/** How often the rows' relative times are told again. */
const RELATIVE_TIME_REFRESH_MS = 30000;

/** How far the other leaderboards fade while one's location is edited. */
const LOCATION_EDIT_BLEND = 0.35;

/** Nowhere without a canvas. */
const placeAt = (room: IRoom, location: VariableLeaderboardLocation) => (width: number, height: number) => placeLeaderboardWindow(room, location, width, height);

/**
 * While an edit runs: the display name typed in the editor, else the suggestion for the variable's
 * technical name, else the published name.
 */
const effectiveChoiceName = (choice: IVariableLeaderboardChoice, edit: VariableLeaderboardLocationEdit): string => {
    const override = edit.draft.displayOverrides[choice.variableId];

    if (override !== undefined) return override;

    const technicalName = edit.context.choices.find(candidate => (candidate.variableId === choice.variableId))?.technicalName;

    return (technicalName !== undefined) ? suggestLeaderboardDisplayName(technicalName) : choice.displayName;
};

/** The published leaderboard as the editor describes it. */
const withEditDraft = (descriptor: IVariableLeaderboardDescriptor, edit: VariableLeaderboardLocationEdit): IVariableLeaderboardDescriptor => ({
    ...descriptor,
    title: edit.draft.title,
    description: edit.draft.description,
    ...edit.draft.location,
    sortMode: edit.draft.sortMode,
    columns: edit.draft.columns.map(column => ({ ...column })),
    choices: descriptor.choices.map(choice => ({ variableId: choice.variableId, displayName: effectiveChoiceName(choice, edit) })),
    pageSizeOption: edit.draft.pageSizeOption,
});

/** The dummy leaderboard of a box never saved: its stacked variables, the first one shown. */
const createDraftDescriptor = (edit: VariableLeaderboardLocationEdit): IVariableLeaderboardDescriptor => {
    const choices = edit.context.choices.map(choice => ({ variableId: choice.variableId, displayName: effectiveChoiceName({ variableId: choice.variableId, displayName: '' }, edit) }));

    return withEditDraft({ overlayInstanceId: 0, queryRevision: 0, title: '', description: '', tileX: 0, tileY: 0, offsetX: 0, altitude: 0, sortMode: 0, columns: [], choices, defaultVariableId: choices.length ? choices[0].variableId : VARIABLE_LEADERBOARD_NULL_VARIABLE_ID, pageSizeOption: 0 }, edit);
};

const onLeaderboardDragged = (room: IRoom) => (x: number, y: number, width: number, height: number) => {
    const location = unprojectLeaderboardWindow(room, x, y, width, height);

    if (location) dragLeaderboardLocation(location);
};

const bodyStateOf = (overlay: VariableLeaderboardOverlay, rows: unknown[] | null): VariableLeaderboardBodyState => {
    if (!overlay.selectedVariableId || (overlay.totalCount === 0)) return 2;

    return rows ? 1 : 0;
};

interface LeaderboardPanelProps {
    room: IRoom;
    overlay: VariableLeaderboardOverlay;
    /** Only for the leaderboard whose location is being edited. */
    edit: VariableLeaderboardLocationEdit | null;
    faded: boolean;
    now: number;
    dropdownOpen: boolean;
    hoveredChoice: string | null;
    setDropdown: (overlayInstanceId: number, open: boolean) => void;
    setHoveredChoice: (choice: { overlayInstanceId: number; variableId: string } | null) => void;
}

/** Redrawn only when its own state changes, not another's. */
const LeaderboardPanel = memo(({ room, overlay, edit, faded, now, dropdownOpen, hoveredChoice, setDropdown, setHoveredChoice }: LeaderboardPanelProps) => {
    const { send } = useWebSocketContext();
    const id = overlay.descriptor.overlayInstanceId;
    const descriptor = edit ? withEditDraft(overlay.descriptor, edit) : overlay.descriptor;
    const shown = edit ? { ...overlay, descriptor } : overlay;
    const rows = leaderboardPageRows(shown);
    const totalKnown = (overlay.totalCount !== null) && (overlay.totalCount > 0);
    const pageCount = leaderboardPageCount(shown);

    return (
        <ScaledRoomOverlay
            place={placeAt(room, descriptor)}
            alpha={faded ? LOCATION_EDIT_BLEND : 1}
            draggable={!!edit}
            onDragged={onLeaderboardDragged(room)}
        >
            <VariableLeaderboardView
                descriptor={descriptor}
                selectedVariableId={overlay.selectedVariableId}
                bodyState={bodyStateOf(shown, rows)}
                rows={(rows ?? []).slice(0, leaderboardPageSize(descriptor))}
                page={overlay.page}
                pageCount={pageCount}
                canPrevious={totalKnown && (overlay.page > 0)}
                canNext={totalKnown && ((overlay.page + 1) < pageCount)}
                now={now}
                dropdownOpen={dropdownOpen}
                hoveredChoice={hoveredChoice}
                onToggleChoices={() => setDropdown(id, !dropdownOpen)}
                onHoverChoice={variableId => setHoveredChoice(variableId ? { overlayInstanceId: id, variableId } : null)}
                onSelectChoice={(variableId) => {
                    selectLeaderboardVariable(send, id, variableId);
                    setDropdown(id, false);
                }}
                onPrevious={() => moveLeaderboardPage(send, id, -1)}
                onNext={() => moveLeaderboardPage(send, id, 1)}
                onProfile={userId => openProfile(send, userId)}
            />
        </ScaledRoomOverlay>
    );
});

const DraftLeaderboardPanel = memo(({ room, edit, now }: { room: IRoom; edit: VariableLeaderboardLocationEdit; now: number }) => {
    const descriptor = createDraftDescriptor(edit);

    return (
        <ScaledRoomOverlay
            place={placeAt(room, descriptor)}
            draggable
            onDragged={onLeaderboardDragged(room)}
        >
            <VariableLeaderboardView
                descriptor={descriptor}
                selectedVariableId={descriptor.choices.length ? descriptor.defaultVariableId : null}
                bodyState={2}
                rows={[]}
                now={now}
            />
        </ScaledRoomOverlay>
    );
});

export const VariableLeaderboardWidget = () => {
    const room = useRoom();
    const leaderboards = useWiredStore(x => x.leaderboards);
    const locationEditId = useWiredStore(x => x.leaderboardLocationEditId);
    const locationEdit = useWiredStore(x => x.leaderboardLocationEdit);
    // The leaderboards whose choice dropdown is open, and the choice row under the pointer.
    const [ openDropdowns, setOpenDropdowns ] = useState<ReadonlySet<number>>(new Set());
    const [ hoveredChoice, setHoveredChoice ] = useState<{ overlayInstanceId: number; variableId: string } | null>(null);
    const now = useClock('epoch', RELATIVE_TIME_REFRESH_MS, leaderboards.length > 0);

    const setDropdown = useCallback((overlayInstanceId: number, open: boolean) => setOpenDropdowns((current) => {
        const next = new Set(current);

        if (open) next.add(overlayInstanceId);
        else next.delete(overlayInstanceId);

        return next;
    }), []);

    if (!room) return null;

    return (
        <>
            {leaderboards.map((overlay) => {
                const id = overlay.descriptor.overlayInstanceId;

                return (
                    <LeaderboardPanel
                        key={id}
                        room={room}
                        overlay={overlay}
                        edit={(locationEdit && (locationEditId === id)) ? locationEdit : null}
                        faded={(locationEditId !== null) && (locationEditId !== id)}
                        now={now}
                        dropdownOpen={openDropdowns.has(id)}
                        hoveredChoice={(hoveredChoice?.overlayInstanceId === id) ? hoveredChoice.variableId : null}
                        setDropdown={setDropdown}
                        setHoveredChoice={setHoveredChoice}
                    />
                );
            })}
            {locationEdit && (locationEditId === 0)
                && (
                    <DraftLeaderboardPanel
                        key="draft"
                        room={room}
                        edit={locationEdit}
                        now={now}
                    />
                )}
        </>
    );
};
