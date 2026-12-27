import { OpenPetPackageComposer } from '@nitrodevco/nitro-packets';
import { useState } from 'react';

import { useWebSocketContext } from '#base/context/communication';
import { useRoomWidget, useRoomWidgetActions } from '#base/context/room';
import { useTranslation } from '#base/context/system';
import { PetPackageData } from '#base/handlers';
import { PET_PACKAGE_WIDGET } from '#base/utils';
import { FurnitureBannerDialogView } from '#base/views/room-widgets/furniture/FurnitureBannerDialogView';

/**
 * Naming the pet inside an unopened package (`petpackage_new` layout). The server has the last word
 * on the name: a refusal comes back here and the box stays shut until something acceptable is typed.
 *
 * Unlike Flash, which says why a name was refused in an alert, the reason is written under the
 * field. Flash builds the older `petpackage` layout when the request carries the pet's image; ours
 * carries none.
 */
export const FurniturePetPackageWidget = () => {
    const request = useRoomWidget<PetPackageData>(PET_PACKAGE_WIDGET);
    const { closeRoomWidget } = useRoomWidgetActions();
    const { send } = useWebSocketContext();
    const [ name, setName ] = useState<string>('');
    const t = useTranslation();

    const data = request?.data;

    if (!request || !data) return null;

    const onClose = () => closeRoomWidget(PET_PACKAGE_WIDGET);

    return (
        <FurnitureBannerDialogView
            layout="petpackage"
            input={{ value: name, onChange: setName }}
            error={data.error && t(data.error, data.error)}
            onConfirm={() => send(new OpenPetPackageComposer({ objectId: data.objectId, name }))}
            onCancel={onClose}
        />
    );
};
