/**
 * Making another avatar over the whole client: the new user flow's look editor, with a name field,
 * the public profile box and a cancel button of its own. What they do is `avatarSwitcherCommands`.
 *
 * - Everything but the background shrinks to fit a desktop under 1040x590.
 * - The line under the field is why the name cannot be used, else what is under way.
 */
import { useEffect, useRef } from 'react';

import { cancelAvatarCreation, editAvatarName, setAvatarPublicProfile, submitAvatarCreation } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useTranslation } from '#base/context/system';
import { useUserStore } from '#base/context/user';
import { useViewportSize } from '#base/hooks';
import { Box, LayoutImage, Region, TextInput } from '#base/theme';

import { OnboardingAvatarEditorView } from '../onboarding/OnboardingAvatarEditorView';
import { OnboardingBackground } from '../onboarding/OnboardingBackground';
import { HITCH_TEXT_BODY_COLOUR, OnboardingImage, OnboardingRedButton, OnboardingText } from '../onboarding/OnboardingWidgets';

const DESIGN = { width: 1040, height: 590 };
/** The main area's top. */
const MAIN_Y = 95;

const FIELD = { x: 650, y: 42, width: 330, height: 31 };
const FIELD_TEXT = { x: 14, y: 3, width: 300, height: 26 };
const MESSAGE = { x: 650, y: 74, width: 340 };
const MESSAGE_ERROR_COLOR = '#ffaaa4';
const PROFILE = { x: 40, y: 400, labelX: 26, height: 22 };
const CANCEL = { x: 40, y: 435 };

const isModified = (event: KeyboardEvent) => event.ctrlKey || event.metaKey || event.altKey;

/**
 * Keeps the keyboard from the client behind while this is up; only the name field gets it, and Tab
 * goes nowhere. The browser's own shortcuts still work.
 */
const useKeyboardHeld = (isFieldFocused: () => boolean) => {
    const fieldFocused = useRef(isFieldFocused);

    useEffect(() => {
        fieldFocused.current = isFieldFocused;
    });

    useEffect(() => {
        const hold = (event: KeyboardEvent) => {
            if (event.key === 'Tab') event.preventDefault();
            else if (fieldFocused.current()) return;
            else if (!isModified(event) && !/^F\d+$/.test(event.key)) event.preventDefault();

            event.stopImmediatePropagation();
        };

        window.addEventListener('keydown', hold, true);
        window.addEventListener('keyup', hold, true);

        return () => {
            window.removeEventListener('keydown', hold, true);
            window.removeEventListener('keyup', hold, true);
        };
    }, []);
};

/** The box is 18x18 with a 2px line across its edge. */
const ProfileBox = ({ checked }: { checked: boolean }) => (
    <pixiGraphics
        eventMode="none"
        layout={false}
        draw={(graphics) => {
            graphics.clear().rect(1, 2, 18, 18).fill(0x103953).stroke({ width: 2, color: 0x88b6d2, alignment: 0.5 });

            if (checked) graphics.rect(5, 6, 10, 10).fill(0xd0f4ff).stroke({ width: 2, color: 0x88b6d2, alignment: 0.5 });
        }}
    />
);

export const AvatarCreationView = () => {
    const t = useTranslation();
    const { send } = useWebSocketContext();
    const { width, height } = useViewportSize();
    const { operation, status, statusIsError, name, nameError, look, publicProfile } = useUserStore(x => x.avatarSwitcher);
    const focused = useRef(false);
    const scale = Math.min(1, width / DESIGN.width, height / DESIGN.height);
    const busy = (operation === 'checkName') || (operation === 'create') || (operation === 'switch');
    const message = nameError || status;

    useKeyboardHeld(() => focused.current);

    return (
        <Region
            interactive
            layout={{ position: 'absolute', left: 0, top: 0, width, height }}
        >
            <OnboardingBackground
                width={width}
                height={height}
            />
            <Box
                scale={scale}
                layout={{ position: 'absolute', left: 0, top: 0, width: DESIGN.width, height: MAIN_Y, transformOrigin: '0% 0%' }}
            >
                <OnboardingImage
                    src={LayoutImage('habbo-friend-bar-com/logo_new.png')}
                    x={40}
                    y={40}
                />
                <OnboardingText
                    text={t('onboarding.choose.your.style', 'My looks')}
                    size={40}
                    color="#ffffff"
                    thickness={50}
                    layout={{ position: 'absolute', left: 185, top: 45 }}
                />
            </Box>
            <Box
                scale={scale}
                layout={{ position: 'absolute', left: Math.floor((width - (DESIGN.width * scale)) / 2), top: MAIN_Y * scale, width: DESIGN.width, height: DESIGN.height - MAIN_Y, transformOrigin: '0% 0%' }}
            >
                <OnboardingAvatarEditorView
                    onReady={(figure, gender) => submitAvatarCreation(send, { figure, gender })}
                    readyActive={!operation && !!name && !nameError && !!look}
                    locked={busy}
                />
                <Box layout={{ position: 'absolute', left: FIELD.x, top: FIELD.y, width: FIELD.width, height: FIELD.height }}>
                    <OnboardingImage src={LayoutImage('habbo-loader-ui/input_field_hitch.png')} />
                    <TextInput
                        value={name}
                        onChange={editAvatarName}
                        onFocusChange={(isFocused) => {
                            focused.current = isFocused;
                        }}
                        editable={!busy}
                        placeholder={t('name', 'Enter name here')}
                        placeholderColor="#666666"
                        fontFamily="Ubuntu"
                        fontSize={18}
                        textColor="#333333"
                        flashFormat={{ bold: true, kerning: false }}
                        backgroundColor={null}
                        focusedBackgroundColor={null}
                        flashPlacement
                        layout={{ position: 'absolute', left: FIELD_TEXT.x, top: FIELD_TEXT.y, width: FIELD_TEXT.width, height: FIELD_TEXT.height }}
                    />
                </Box>
                <OnboardingText
                    text={message}
                    size={13}
                    color={(nameError || statusIsError) ? MESSAGE_ERROR_COLOR : HITCH_TEXT_BODY_COLOUR}
                    bold
                    width={MESSAGE.width}
                    layout={{ position: 'absolute', left: MESSAGE.x, top: MESSAGE.y }}
                />
                <Box
                    cursor={busy ? 'default' : 'pointer'}
                    onPointerTap={() => !busy && setAvatarPublicProfile(!publicProfile)}
                    layout={{ position: 'absolute', left: PROFILE.x, top: PROFILE.y, height: PROFILE.height, paddingLeft: PROFILE.labelX }}
                >
                    <ProfileBox checked={publicProfile} />
                    <OnboardingText
                        text={t('login.create_avatar.public_profile', 'Make my profile public')}
                        size={16}
                        color="#ffffff"
                    />
                </Box>
                <OnboardingRedButton
                    caption={t('generic.cancel', 'Cancel')}
                    onPress={cancelAvatarCreation}
                    active={!busy}
                    layout={{ left: CANCEL.x, top: CANCEL.y }}
                />
            </Box>
        </Region>
    );
};
