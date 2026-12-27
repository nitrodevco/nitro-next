/** "Capture" selects what the user's own avatar is carrying. */
import { RoomObjectVariableEnum } from '@nitrodevco/nitro-api';

import { useOwnRoomObject } from '#base/context/room';
import { ActorHasHandItemConditionForm, selectActorHasHandItem, WiredElementView } from '#base/wired';

import { HandItemSection } from '../shared/HandItemSection';

export const ActorHasHandItemView: WiredElementView<ActorHasHandItemConditionForm> = ({ form, setForm }) => {
    const ownRoomObject = useOwnRoomObject();

    const captureHandItem = () => {
        if (!ownRoomObject) return;

        const handItem = ownRoomObject.model.getValue<number>(RoomObjectVariableEnum.FigureCarryObject) ?? 0;

        setForm(current => selectActorHasHandItem(current, handItem));
    };

    return (
        <HandItemSection
            handItems={form.handItems}
            selected={form.handItem}
            onSelect={handItem => setForm({ handItem })}
            onCapture={captureHandItem}
        />
    );
};
