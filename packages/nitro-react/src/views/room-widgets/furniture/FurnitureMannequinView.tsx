import { AvatarGenderType } from '@nitrodevco/nitro-api';
import { useState } from 'react';

import { useTranslation } from '#base/context/system';
import { Box, LayoutImage, TemplateBindings, TemplateWindow, ThemeImage, useAvatarImageTexture, useTemplateFrame, useTemplateLibrary } from '#base/theme';

/**
 * Which face of the dialog is showing. Only the save screen and the way back from it are reached by
 * clicking; the rest is decided on open.
 */
export type MannequinScreen = 'main' | 'save' | 'peer' | 'no-club' | 'wrong-gender';

export interface FurnitureMannequinViewProps {
    name: string;
    /** Already resolved for the screen: the dummy wearing the outfit, or you wearing it. */
    figure: string;
    gender: AvatarGenderType;
    /** What the outfit costs, which is what puts the club badge over the preview. */
    clubLevel: number;
    screen: MannequinScreen;
    onScreenChange: (screen: MannequinScreen) => void;
    onSaveName: (name: string) => void;
    onSaveOutfit: () => void;
    onWear: () => void;
    onClose: () => void;
}

const LIBRARY = 'habbo-room-ui-com';

const CONTENT_TEMPLATES: Record<MannequinScreen, string> = {
    main: `${LIBRARY}/mannequin_controller_main_xml`,
    save: `${LIBRARY}/mannequin_controller_save_xml`,
    peer: `${LIBRARY}/mannequin_peer_main_xml`,
    'no-club': `${LIBRARY}/mannequin_no_club_xml`,
    'wrong-gender': `${LIBRARY}/mannequin_wrong_gender_xml`,
};

type NameState = 'hint' | 'writing' | 'saved';

/** The name field's colour in each state. */
const NAME_COLORS: Record<NameState, number> = { hint: 0x777777, writing: 0x88aa88, saved: 0x000000 };

/** The club icon's style; VIP's is 14. */
const CLUB_ICON_STYLE = '13';
const VIP_ICON_STYLE = '14';

/**
 * A mannequin (`MannequinWidget`, `mannequin_widget_frame_xml`), with one of five contents by
 * screen. The name field shows a hint until a name is saved. Enter saves it, so does
 * `configure_button` before it opens the save screen, and so does the field losing the focus with a
 * changed name.
 *
 * The layout's save screen description names `${mannequin.widget.savetext ` with a stray space and
 * no closing brace, so `mannequin.widget.savetext` is asked for.
 *
 * Not ported: opening the club centre from `get_club_button`, which only closes.
 */
export const FurnitureMannequinView = ({
    name,
    figure,
    gender,
    clubLevel,
    screen,
    onScreenChange,
    onSaveName,
    onSaveOutfit,
    onWear,
    onClose,
}: FurnitureMannequinViewProps) => {
    const t = useTranslation();
    const templates = useTemplateLibrary(LIBRARY);
    const { texture } = useAvatarImageTexture(figure, gender, { direction: 2 });
    const frame = useTemplateFrame({ id: 'mannequin', centered: true, rememberPosition: false, onClose });
    const [ draft, setDraft ] = useState<string>(name);
    const [ nameState, setNameState ] = useState<NameState>(name.length ? 'saved' : 'hint');
    const [ lastName, setLastName ] = useState<string>(name);

    if (name !== lastName) {
        setLastName(name);
        setDraft(name);
        setNameState(name.length ? 'saved' : 'hint');
    }

    const content = templates?.[CONTENT_TEMPLATES[screen]];

    /** `saveOutfitName`: what the field holds is the name, and it shows as saved. */
    const saveName = () => {
        onSaveName(draft);
        setNameState('saved');
    };

    const preview = (
        <Box layout={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', overflow: 'hidden' }}>
            <ThemeImage
                src={LayoutImage(`${LIBRARY}/mannequin_preview_bg.png`)}
                bitmap={{ stretchedX: false, stretchedY: false }}
                layout={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}
            />
            {texture && (
                <ThemeImage
                    texture={texture}
                    bitmap={{ stretchedX: false, stretchedY: false, pivot: 'center' }}
                    layout={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}
                />
            )}
        </Box>
    );

    const quotedName = name.length ? `'${name}'` : undefined;

    const bindings: TemplateBindings = {
        preview_image: { children: preview },
        club_icon: { visible: clubLevel > 0, style: (clubLevel > 1) ? VIP_ICON_STYLE : CLUB_ICON_STYLE },
    };

    switch (screen) {
        case 'main':
            Object.assign(bindings, {
                outfit_name_set: {
                    caption: (nameState === 'hint') ? t('mannequin.widget.set_name_hint') : draft,
                    color: NAME_COLORS[nameState],
                    italic: nameState === 'hint',
                    // A click clears the hint, or edits a saved name.
                    onPointerTap: () => {
                        if (nameState === 'hint') setDraft('');
                        if (nameState !== 'writing') setNameState('writing');
                    },
                    onChange: (text: string) => {
                        setDraft(text);
                        setNameState('writing');
                    },
                    onEnter: saveName,
                    onBlur: () => {
                        if ((nameState === 'writing') && (draft !== name)) saveName();
                    },
                },
                write_deco: { asset: LayoutImage(`${LIBRARY}/small_pen.png`) },
                configure_button: {
                    onPointerTap: () => {
                        saveName();
                        onScreenChange('save');
                    },
                },
                wear_button: { onPointerTap: onWear },
            } satisfies TemplateBindings);
            break;
        case 'save':
            Object.assign(bindings, {
                save_button: { onPointerTap: onSaveOutfit },
                outfit_name_show: { caption: quotedName },
                description: { caption: '${mannequin.widget.savetext}' },
                back_region: { onPointerTap: () => onScreenChange('main') },
            } satisfies TemplateBindings);
            break;
        case 'peer':
            Object.assign(bindings, {
                wear_button: { onPointerTap: onWear },
                outfit_name_show: { caption: quotedName },
            } satisfies TemplateBindings);
            break;
        case 'no-club':
            Object.assign(bindings, { get_club_button: { onPointerTap: onClose } } satisfies TemplateBindings);
            break;
        case 'wrong-gender':
            Object.assign(bindings, { ok_button: { onPointerTap: onClose } } satisfies TemplateBindings);
            break;
    }

    if (!content) return null;

    return (
        <TemplateWindow
            id={`${LIBRARY}/mannequin_widget_frame_xml`}
            frame={frame}
            bindings={{ '': { added: [ { key: screen, from: content, bindings } ] } }}
        />
    );
};
