/**
 * The cursed dragon adoption window (`CursedDragonAdoptionView`), opened by
 * `cursed_dragon_adoption/open`. The claim is for a blue or a purple dragon, after a confirmation.
 *
 * Not ported: the preview of the two dragons. The widget stays hidden until then, as Flash's does
 * without the pet data.
 */
import { useEffect, useRef, useState } from 'react';

import { claimCursedDragon } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { CURSED_DRAGON_CHOICE_BLUE, CURSED_DRAGON_CHOICE_PURPLE, CURSED_DRAGON_CLAIM_STATE_AVAILABLE, CURSED_DRAGON_CLAIM_STATE_CLAIMED, useCursedDragonAdoptionStore } from '#base/context/cursed-dragon-adoption';
import { useTranslation, useWindowActions } from '#base/context/system';
import { TemplateWindow, useTemplate, useTemplateFitHeight, useTemplateFrame } from '#base/theme';

const TEMPLATE = 'habbo-catalog-com/cursed_dragon_adoption_xml';

/** The window fits itself to the desktop down to its title bar and this much of the scene, which then scrolls. */
const MIN_CONTENT_HEIGHT = 100;

export interface CursedDragonAdoptionViewProps {
    onClose: () => void;
}

export const CursedDragonAdoptionView = ({ onClose }: CursedDragonAdoptionViewProps) => {
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const claimState = useCursedDragonAdoptionStore(x => x.claimState);
    const { showConfirm, closeDialog } = useWindowActions();
    // The open confirmation's dialog id, or -1.
    const [ confirmation, setConfirmation ] = useState(-1);
    // The same id for the callbacks and effects, which outlive the render that set it.
    const confirmationRef = useRef(-1);

    const canClaim = (claimState === CURSED_DRAGON_CLAIM_STATE_AVAILABLE);

    /** Takes the dialog down without its callbacks. */
    const closeConfirmation = () => {
        if (confirmationRef.current === -1) return;

        closeDialog(confirmationRef.current);
        confirmationRef.current = -1;
        setConfirmation(-1);
    };

    // A claim no longer available closes the confirmation.
    useEffect(() => {
        if (!canClaim) closeConfirmation();
    }, [ canClaim ]);

    // The window takes its confirmation with it when it goes.
    useEffect(() => () => {
        if (confirmationRef.current !== -1) closeDialog(confirmationRef.current);
    }, []);

    const frame = useTemplateFrame({ id: 'cursed_dragon_adoption', centered: true, keepFullHeightVisible: true, rememberPosition: false, onClose });
    const template = useTemplate(TEMPLATE);
    const height = useTemplateFitHeight(template, (template?.elements[0]?.margins?.[1] ?? 0) + MIN_CONTENT_HEIGHT);

    const confirmAdoption = (choice: number) => {
        if (!canClaim || (confirmationRef.current !== -1)) return;

        const colour = t((choice === CURSED_DRAGON_CHOICE_BLUE) ? 'cursed_dragon_adoption.blue.name' : 'cursed_dragon_adoption.purple.name');
        const done = () => {
            confirmationRef.current = -1;
            setConfirmation(-1);
        };
        const id = showConfirm(
            t('cursed_dragon_adoption.confirm.title'),
            t('cursed_dragon_adoption.confirm.desc', '', { colour }),
            () => {
                done();
                claimCursedDragon(send, choice);
            },
            { onCancel: done, onClose: done },
        );

        confirmationRef.current = id;
        setConfirmation(id);
    };

    const caption = (claimState === CURSED_DRAGON_CLAIM_STATE_CLAIMED) ? '${cursed_dragon_adoption.adopted}' : '${cursed_dragon_adoption.adopt}';
    const disabled = !canClaim || (confirmation !== -1);

    return (
        <TemplateWindow
            id={TEMPLATE}
            frame={frame}
            height={height}
            bindings={{
                header_button_help: { visible: false },
                dragon_live_preview: { visible: false },
                blue_adopt: { caption, disabled, onPointerTap: () => confirmAdoption(CURSED_DRAGON_CHOICE_BLUE) },
                purple_adopt: { caption, disabled, onPointerTap: () => confirmAdoption(CURSED_DRAGON_CHOICE_PURPLE) },
            }}
        />
    );
};
