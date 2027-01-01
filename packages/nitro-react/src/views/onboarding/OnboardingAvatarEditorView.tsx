/**
 * "Choose your style"'s look editor (`onBoardingHcSteps/AvatarEditor`), filling the flow's main
 * area from 0,0: the parts grid, the colours of the category being edited, the figure at twice its
 * size with its glow, halo and clouds, the gender buttons and dice, and "I'm ready".
 *
 * - The grid has a row per category (`hr hd ch lg sh`) of up to five buttons, each drawing its part
 *   alone in the category's colours. A head is cropped to the head, anything else to its bounds.
 * - "I'm ready" sits at 755,435 because Flash works out its `x` from a button not yet drawn, so of
 *   width 0.
 *
 * The HC teaser and its HC-only parts are not shown: Flash turns them off
 * (`setHcVisibility(false)`).
 */
import { AvatarGenderType, IPartColor } from '@nitrodevco/nitro-api';

import { useOnboardingActions, useOnboardingStore } from '#base/context/onboarding';
import { useTranslation } from '#base/context/system';
import { Box, LayoutImage, useAvatarImageTexture } from '#base/theme';
import { getOnboardingColors, getOnboardingFigureString, getOnboardingPartFigure, getOnboardingPartIds, getOnboardingWornParts, ONBOARDING_CATEGORIES } from '#base/utils';

import { OnboardingCloudsView } from './OnboardingCloudsView';
import { HITCH_TEXT_BODY_COLOUR, OnboardingColorButton, OnboardingGreenButton, OnboardingImage, OnboardingRadioButton, OnboardingRandomizeButton, OnboardingRoundButton, OnboardingText } from './OnboardingWidgets';

/** Where the editor's pieces are. */
const GRID = { x: 40, y: 50 };
const GRID_COLUMN = 60;
const GRID_ROW = 63;
const COLORS = { x: 375, y: 50 };
const COLOR_COLUMN = 52;
const COLOR_ROW = 63;
const COLORS_PER_ROW = 4;
const FIGURE = { x: 750, y: 90 };
const FIGURE_SCALE = 2;
const FIGURE_DIRECTION = 4;
const THUMB_DIRECTION = 2;
const GENDER = { x: 655, y: 105 };
const READY = { x: 755, y: 435 };
const CANT_DECIDE = { x: 715, y: 380, width: 300 };
const HEADERS = [ { key: 'onboarding.your.looks', fallback: 'Choose looks', x: 35 }, { key: 'onboarding.your.colour', fallback: 'Choose colour', x: 370 }, { key: 'onboarding.this.is.your.habbo', fallback: 'This is your Habbo', x: 650 } ];

/**
 * A part button's thumbnail: the part on its own, centred in the 50x53 button. Made with no gender,
 * as in Flash, so no body is filled in around the part.
 */
const OnboardingPartThumb = ({ figure, head }: { figure: string; head: boolean }) => {
    const { texture, width, height } = useAvatarImageTexture(figure, undefined, { headOnly: head, cropped: true, direction: THUMB_DIRECTION });

    if (!texture) return null;

    return (
        <pixiSprite
            texture={texture}
            eventMode="none"
            layout={{ position: 'absolute', left: Math.trunc((50 - width) / 2), top: Math.trunc((53 - height) / 2), width, height }}
        />
    );
};

/** The figure at twice its size, pixel for pixel. */
const OnboardingFigure = ({ figure, gender }: { figure: string; gender: AvatarGenderType }) => {
    const { texture, width, height } = useAvatarImageTexture(figure, gender, { direction: FIGURE_DIRECTION });

    if (!texture) return null;

    return (
        <pixiSprite
            texture={texture}
            eventMode="none"
            layout={{ position: 'absolute', left: FIGURE.x, top: FIGURE.y, width: width * FIGURE_SCALE, height: height * FIGURE_SCALE }}
        />
    );
};

interface OnboardingAvatarEditorViewProps {
    /** "I'm ready", with the figure and gender to save. */
    onReady: (figure: string, gender: AvatarGenderType) => void;
    /** Off, "I'm ready" cannot be pressed. */
    readyActive?: boolean;
    /** Nothing in the editor can be pressed. */
    locked?: boolean;
}

export const OnboardingAvatarEditorView = ({ onReady, readyActive = true, locked = false }: OnboardingAvatarEditorViewProps) => {
    const t = useTranslation();
    const editor = useOnboardingStore(x => x.editor);
    const { rollFigure, chooseGender, clickPart, selectColor } = useOnboardingActions();

    if (!editor) return null;

    const gender = editor.gender;
    const figure = editor.figures[gender];
    const figureString = getOnboardingFigureString(figure);
    const worn = getOnboardingWornParts(editor);
    const colors: IPartColor[] = getOnboardingColors(editor.editing);

    return (
        <Box
            interactiveChildren={!locked}
            layout={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}
        >
            <OnboardingImage
                src={LayoutImage('habbo-friend-bar-com/avatar_halo.png')}
                x={FIGURE.x + 35}
                y={290}
                blendMode="overlay"
            />
            <OnboardingImage
                src={LayoutImage('habbo-friend-bar-com/avatar_glow.png')}
                x={FIGURE.x - 55}
                y={FIGURE.y}
                blendMode="add"
            />
            <OnboardingFigure
                figure={figureString}
                gender={gender}
            />
            <OnboardingCloudsView
                roll={editor.rolls}
                drift={editor.cloudDrift}
                layout={{ left: FIGURE.x, top: FIGURE.y }}
            />
            {HEADERS.map(header => (
                <OnboardingText
                    key={header.key}
                    text={t(header.key, header.fallback)}
                    size={24}
                    color={HITCH_TEXT_BODY_COLOUR}
                    width={300}
                    thickness={50}
                    layout={{ position: 'absolute', left: header.x, top: 5 }}
                />
            ))}
            <Box layout={{ position: 'absolute', left: GENDER.x, top: GENDER.y, flexDirection: 'row', alignItems: 'flex-start' }}>
                <OnboardingRadioButton
                    caption={t('gender.male', 'Male')}
                    on={LayoutImage('habbo-friend-bar-com/button_boy_active.png')}
                    off={LayoutImage('habbo-friend-bar-com/button_boy.png')}
                    selected={gender === AvatarGenderType.Male}
                    onSelect={() => (gender !== AvatarGenderType.Male) && chooseGender(AvatarGenderType.Male)}
                />
                <Box layout={{ marginLeft: 60 }}>
                    <OnboardingRadioButton
                        caption={t('gender.female', 'Female')}
                        on={LayoutImage('habbo-friend-bar-com/button_girl_active.png')}
                        off={LayoutImage('habbo-friend-bar-com/button_girl.png')}
                        selected={gender === AvatarGenderType.Female}
                        onSelect={() => (gender !== AvatarGenderType.Female) && chooseGender(AvatarGenderType.Female)}
                    />
                </Box>
                <Box layout={{ marginLeft: 30, marginTop: -10, width: 50, height: 52 }}>
                    <OnboardingRandomizeButton
                        onPress={rollFigure}
                        layout={{ left: 0, top: 0 }}
                    />
                </Box>
            </Box>
            <OnboardingGreenButton
                caption={t('onboarding.button.ready', 'I\'m ready')}
                onPress={() => onReady(figureString, gender)}
                active={readyActive}
                layout={{ left: READY.x, top: READY.y }}
            />
            <OnboardingText
                text={t('onboarding.cant.decide', 'Can\'t decide? Don\'t worry, you can change your clothes later!')}
                size={12}
                color="#ffffff"
                bold
                width={CANT_DECIDE.width}
                layout={{ position: 'absolute', left: CANT_DECIDE.x, top: CANT_DECIDE.y }}
            />
            {ONBOARDING_CATEGORIES.map((category, row) => getOnboardingPartIds(category, gender).map((part, column) => (
                <OnboardingRoundButton
                    key={`${category}_${part}`}
                    selected={worn.includes(part)}
                    editing={editor.editingButton === `${category}_${part}`}
                    onPress={() => clickPart(category, part)}
                    layout={{ left: GRID.x + (column * GRID_COLUMN), top: GRID.y + (row * GRID_ROW) }}
                >
                    <OnboardingPartThumb
                        figure={getOnboardingPartFigure(figure, category, part)}
                        head={category === 'hd'}
                    />
                </OnboardingRoundButton>
            )))}
            {colors.map((color, index) => (
                <OnboardingColorButton
                    key={`${editor.editing}_${color.id}`}
                    rgb={color.rgb}
                    selected={editor.selectedColors[editor.editing] === String(color.id)}
                    onPress={() => selectColor(editor.editing, String(color.id))}
                    layout={{ left: COLORS.x + ((index % COLORS_PER_ROW) * COLOR_COLUMN), top: COLORS.y + (Math.floor(index / COLORS_PER_ROW) * COLOR_ROW) }}
                />
            ))}
        </Box>
    );
};
