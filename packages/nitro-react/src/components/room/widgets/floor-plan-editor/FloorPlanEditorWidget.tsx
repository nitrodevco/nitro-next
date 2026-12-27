/**
 * The floor plan editor (`BCFloorPlanEditor`). It is a room widget, unlike in Flash, because
 * everything it edits belongs to the room you are standing in and goes with it.
 *
 * Its gates:
 *
 * - The editor is only mounted for someone with rights in the room. `RoomInfoView` makes the same
 *   check; it is repeated here so a stale window closes itself on the way into a room where the
 *   rights are gone.
 * - Saving is enabled only while Builder's Club has time left, or for `hasSecurity(4)`. The
 *   countdown runs for the whole session, in `registerRoomFloorPlanHandlers`.
 * - The `BUILDER_AT_WORK` perk is what lifts the 3025 tile cap.
 *
 * The entry tile and the occupied tiles are asked for every time the window is shown, and the map
 * itself never, since the room already sent it on the way in.
 */
import { RoomControllerLevelEnum, RoomThicknessType } from '@nitrodevco/nitro-api';
import { useEffect, useMemo, useState } from 'react';

import { requestFloorPlanData, saveFloorPlan, saveFloorPlanImport } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useOwnControllerLevel, useRoomFloorPlanActions, useRoomStore } from '#base/context/room';
import { useIsWindowVisible, useTranslation, useWindowActions } from '#base/context/system';
import { ClientGates, PerkCodes, useClientGate, useOwnPerkAllowed, useUserStore } from '#base/context/user';
import { createFloorPlanModel, floorPlanModelText, FloorPlanTile } from '#base/utils';
import { FloorPlanEditorView } from '#base/views/room-widgets/floor-plan-editor/FloorPlanEditorView';

export const FloorPlanEditorWidget = () => {
    const t = useTranslation();
    const { send } = useWebSocketContext();
    const isVisible = useIsWindowVisible('floor_plan_editor');
    const controllerLevel = useOwnControllerLevel();
    const saveWithoutClub = useClientGate(ClientGates.FloorPlanSaveWithoutClub);

    const rows = useRoomStore(x => x.floorPlanRows);
    const receivedModel = useRoomStore(x => x.floorPlanReceivedModel);
    const occupiedTiles = useRoomStore(x => x.floorPlanOccupiedTiles);
    const entryPoint = useRoomStore(x => x.floorPlanEntryPoint);
    const entryPointDir = useRoomStore(x => x.floorPlanEntryPointDir);
    const fixedWallsHeight = useRoomStore(x => x.floorPlanFixedWallsHeight);
    const wallThickness = useRoomStore(x => x.floorPlanWallThickness);
    const floorThickness = useRoomStore(x => x.floorPlanFloorThickness);

    // The perk that lifts the area cap.
    const largeFloorPlansAllowed = useOwnPerkAllowed(PerkCodes.BuilderAtWork);
    const buildersClubSecondsLeft = useUserStore(x => x.buildersClubSecondsLeft);

    const { hideWindow, showSimpleAlert } = useWindowActions();
    const { setFloorPlanRows, setFloorPlanReceivedModel, setFloorPlanEntryPoint, setFloorPlanEntryPointDir, setFloorPlanThickness, setFloorPlanFixedWallsHeight } = useRoomFloorPlanActions();

    /** One alert per received map, however many times the limit is hit. */
    const [ alertedFor, setAlertedFor ] = useState<string | undefined>(undefined);

    const model = useMemo(
        () => createFloorPlanModel(rows.map(row => `${row}\r`).join(''), { reserved: occupiedTiles, largeFloorPlansAllowed }),
        [ rows, occupiedTiles, largeFloorPlansAllowed ],
    );

    useEffect(() => {
        if (!isVisible) return;

        requestFloorPlanData(send);
    }, [ isVisible, send ]);

    if (!isVisible) return null;

    /* Only someone with rights in the room gets the editor. */
    if (Number(controllerLevel) < Number(RoomControllerLevelEnum.Guest)) return null;

    /* Builder's Club, or `hasSecurity(4)`. */
    const canSave = (buildersClubSecondsLeft > 0) || saveWithoutClub;
    const modelData = floorPlanModelText(model);

    const onCommit = (nextRows: string[], nextEntryPoint: FloorPlanTile | null) => {
        setFloorPlanRows(nextRows);

        if (nextEntryPoint) setFloorPlanEntryPoint(nextEntryPoint);
    };

    return (
        <FloorPlanEditorView
            model={model}
            modelData={modelData}
            receivedModel={receivedModel}
            entryPoint={entryPoint}
            entryPointDir={entryPointDir}
            wallThickness={wallThickness}
            floorThickness={floorThickness}
            fixedWallsHeight={fixedWallsHeight}
            canSave={canSave}
            onCommit={onCommit}
            onSizeLimitReached={() => {
                if (alertedFor === receivedModel) return;

                setAlertedFor(receivedModel);
                showSimpleAlert({ caption: t('floor.plan.editor.alert'), message: t('floor.plan.editor.size.limit.exceeded') });
            }}
            onEntryPointDirChange={setFloorPlanEntryPointDir}
            onThicknessChange={(nextWallThickness: RoomThicknessType, nextFloorThickness: RoomThicknessType) => setFloorPlanThickness(nextWallThickness, nextFloorThickness)}
            onFixedWallsHeightChange={setFloorPlanFixedWallsHeight}
            onSave={fixedHeight => saveFloorPlan(send, {
                modelData,
                entryPointX: entryPoint?.x ?? 0,
                entryPointY: entryPoint?.y ?? 0,
                entryPointDir,
                wallThickness,
                floorThickness,
                fixedWallsHeight: fixedHeight,
            })}
            onReload={() => {
                // Puts the last received map back and asks for the door and the occupied tiles
                // again.
                setFloorPlanReceivedModel(receivedModel);
                setAlertedFor(undefined);
                requestFloorPlanData(send);
            }}
            onSaveImport={importedModelData => saveFloorPlanImport(send, {
                modelData: importedModelData,
                entryPointX: entryPoint?.x ?? 0,
                entryPointY: entryPoint?.y ?? 0,
                entryPointDir,
                wallThickness,
                floorThickness,
            })}
            onClose={() => hideWindow('floor_plan_editor')}
        />
    );
};
