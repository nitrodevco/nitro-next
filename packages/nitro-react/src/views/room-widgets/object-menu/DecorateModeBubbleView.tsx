import { useRoomSessionActions } from '#base/context/room';
import { TemplateBindings, TemplateWindow } from '#base/theme';

import { useButtonMenu } from './useButtonMenu';

/** The bubble's opacity; the layout's own `blend` of 0.5 never shows. */
const BLEND = 0.8;

/**
 * The bubble over your avatar while you decorate (`DecorateModeView`, layout
 * `own_avatar_decorating`), with the one row that ends decorating.
 */
export const DecorateModeBubbleView = () => {
    const { setIsDecorating } = useRoomSessionActions();
    const { showButton } = useButtonMenu();
    const bindings: TemplateBindings = { '': { alpha: BLEND } };

    showButton(bindings, 'decorate', () => setIsDecorating(false));

    return (
        <TemplateWindow
            id="habbo-room-ui-com/own_avatar_decorating"
            bindings={bindings}
        />
    );
};
