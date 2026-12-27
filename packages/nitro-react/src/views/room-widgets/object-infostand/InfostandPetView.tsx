import { ISimpleRoomObjectData, PetType, RoomGeometryScaleType } from '@nitrodevco/nitro-api';
import { PetInfoMessageType } from '@nitrodevco/nitro-packets';

import { useConfigBoolean, useTranslation } from '#base/context/system';
import { useChatPetFace } from '#base/hooks';
import { Box, CountdownWidget, LayoutImage, TemplateBindings, TemplateWindow, TemplateWindows, ThemeImage } from '#base/theme';
import { petTypeFromFigure, twoDigits } from '#base/utils';
import { PET_ENERGY_BAR_COLORS, PET_EXPERIENCE_BAR_COLORS, PET_HAPPINESS_BAR_COLORS, PET_WELLBEING_BAR_COLORS, PetBarColors } from '#base/views/shared/petBarColors';
import { PET_BAR_HEIGHT, PET_BAR_WIDTH, PetPercentageBar } from '#base/views/shared/PetPercentageBar';

import { arrangeInfostandButtons } from './infostandButtons';

/**
 * The pet panel (`InfoStandPetView`, layout `pet_view`): name, breed, picture, level, status bars,
 * respect, age, owner and the command buttons.
 *
 * A monsterplant shows its wellbeing and time to grow in place of the three bars, and no level or
 * respect. Until the info arrives the panel is the name and picture alone, with no buttons. The
 * countdown is never `countdown:running` in this layout, so it shows the seconds it was given.
 */
export interface InfostandPetViewProps {
    objectData: ISimpleRoomObjectData;
    /** What the server has said about this pet, once it has been asked. */
    info: PetInfoMessageType | undefined;
    /** The pet's own figure string, so the panel can draw it while the info is still coming. */
    figure: string;
    posture: string;
    /** The pet's name, which the room knows before the info arrives. */
    name: string;
    /** How many pet respects the viewer has left today. */
    respectLeft: number;
    /** The viewer owns the pet. */
    isOwnPet: boolean;
    canRemovePet: boolean;
    /** Whether the viewer may move and rotate it, before the monsterplant test. */
    canMoveAndRotate: boolean;
    onRespect: () => void;
    /** Both the pick up and the kick button. */
    onPickUp: () => void;
    /** Opens the `pet_accessories` catalogue page. */
    onBuyFood: () => void;
    /** Opens the training window on this pet. */
    onTrain: () => void;
    onTreat: () => void;
    onMove: () => void;
    onRotate: () => void;
    onRename: () => void;
    onClose: () => void;
}

/** The pet types whose rarity line shows. */
const RARITY_PET_TYPES = [ 16, 26 ];

/** Only this pet type has a special skill. */
const SKILL_PET_TYPE = 15;

/** The border is this much taller than the element list. */
const BORDER_PADDING = 20;

/** `avatar_image` is 80x83; the picture is copied into a bitmap of its size. */
const AVATAR_IMAGE_WIDTH = 80;
const AVATAR_IMAGE_HEIGHT = 83;

/** In the layout's child order, which is the order they are arranged in; each region holds `btn_<name>`. */
const BUTTON_REGIONS = [ 'pick', 'train', 'buy_food', 'petrespect', 'pettreat', 'kick', 'rotate', 'move', 'rename' ] as const;

type ButtonRegion = typeof BUTTON_REGIONS[number];

/** The bars: the default list's three, or the monsterplant's wellbeing. */
const DEFAULT_STATES = [ 'happiness', 'experience', 'energy' ] as const;
const MONSTERPLANT_STATES = [ 'wellbeing' ] as const;

/**
 * How many of the pet's positive skill thresholds its level has reached, 0 to 4: the `n` of
 * `pet_skill_level_<n>`.
 */
const getSkillLevelIndex = (level: number, thresholds: number[]) => thresholds.filter(threshold => (threshold > 0) && (level >= threshold)).length;

/** `h:mm:ss`. */
const formatSeconds = (value: number) => {
    const total = Math.max(0, Math.floor(value));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total - (hours * 3600)) / 60);
    const seconds = total - (hours * 3600) - (minutes * 60);

    return `${hours}:${twoDigits(minutes)}:${twoDigits(seconds)}`;
};

export const InfostandPetView = ({ info, figure, posture, name, respectLeft, isOwnPet, canRemovePet, canMoveAndRotate, onRespect, onPickUp, onBuyFood, onTrain, onTreat, onMove, onRotate, onRename, onClose }: InfostandPetViewProps) => {
    const t = useTranslation();
    const { texture: petTexture } = useChatPetFace(figure, posture, { scale: RoomGeometryScaleType.ZoomedIn, direction: 2 });
    const petEnhancementsEnabled = useConfigBoolean('pet.enhancements.enabled');
    // The type comes from the pet's figure, not its breed.
    const petType = petTypeFromFigure(figure);
    const isMonsterplant = !!info && (petType === PetType.MONSTERPLANT);
    const showsSkill = !!info && petEnhancementsEnabled && (petType === SKILL_PET_TYPE);
    const showsRarity = RARITY_PET_TYPES.includes(petType);
    const growing = !!info && (info.remainingGrowingSeconds > 0);

    const shownButtons: Record<ButtonRegion, boolean> = info
        ? {
                pick: isMonsterplant ? canRemovePet : isOwnPet,
                train: !isMonsterplant && isOwnPet,
                buy_food: !isMonsterplant,
                petrespect: !isMonsterplant && (respectLeft > 0),
                pettreat: isMonsterplant && (info.energy > 0) && ((info.energy / info.maxEnergy) < 0.98),
                kick: !isMonsterplant && canRemovePet,
                rotate: isMonsterplant && canMoveAndRotate,
                move: isMonsterplant && canMoveAndRotate,
                rename: isOwnPet && (!isMonsterplant || !info.canRevive),
            }
        : { pick: false, train: false, buy_food: false, petrespect: false, pettreat: false, kick: false, rotate: false, move: false, rename: false };

    const bindings: TemplateBindings = {
        '#close': { onPointerTap: onClose },
        name_text: { caption: info?.name.length ? info.name : name },
        // The picture is centred in `avatar_image` and cut at its edges.
        avatar_image: {
            children: petTexture && (
                <Box layout={{ position: 'absolute', left: 0, top: 0, width: AVATAR_IMAGE_WIDTH, height: AVATAR_IMAGE_HEIGHT, overflow: 'hidden' }}>
                    <ThemeImage
                        texture={petTexture}
                        width={petTexture.width}
                        height={petTexture.height}
                        layout={{ position: 'absolute', left: Math.round((AVATAR_IMAGE_WIDTH - petTexture.width) / 2), top: Math.round((AVATAR_IMAGE_HEIGHT - petTexture.height) / 2) }}
                    />
                </Box>
            ),
        },
        level_container: { visible: !!info },
        btn_pick: { onPointerTap: onPickUp },
        btn_kick: { onPointerTap: onPickUp },
        btn_buy_food: { onPointerTap: onBuyFood },
        btn_train: { onPointerTap: onTrain },
        btn_petrespect: { onPointerTap: onRespect, caption: t('infostand.button.petrespect', '', { count: String(respectLeft) }) },
        btn_pettreat: { onPointerTap: onTreat },
        btn_move: { onPointerTap: onMove },
        btn_rotate: { onPointerTap: onRotate },
        // The layout's button has no caption, so the code sets it.
        btn_rename: { onPointerTap: onRename, caption: t('infostand.pet.rename.title', 'Rename pet') },
    };

    for (const region of BUTTON_REGIONS) bindings[`button_list/${region}`] = { visible: shownButtons[region] };

    if (!info) bindings.infostand_element_list = { show: [ 'name_text', 'image_container' ] };

    if (info) {
        const rarityText = t('infostand.pet.text.raritylevel', '', { level: t(`infostand.pet.raritylevel.${info.rarityLevel}`) });
        const state = (key: string, value: number, max: number, colors: PetBarColors, valueText?: string) => {
            bindings[`status_${key}_value_text`] = { caption: valueText ?? `${value}/${max}` };
            bindings[`status_${key}_bitmap`] = {
                children: (
                    <PetPercentageBar
                        value={value}
                        max={max}
                        colors={colors}
                    />
                ),
            };
        };

        Object.assign(bindings, {
            breed_text: { caption: t(`pet.breed.${petType}.${info.breedId}`) },
            level_text: { visible: !isMonsterplant, caption: t('pet.level', '', { level: String(info.level), maxlevel: String(info.maxLevel) }) },
            status_skill_text: { visible: showsSkill, caption: t(`infostand.pet.text.skill.${petType}`) },
            skill_level_indicator: { visible: showsSkill, asset: LayoutImage(`habbo-room-ui-com/pet_skill_level_${getSkillLevelIndex(info.level, info.skillTresholds)}.png`) },
            status_item_list_default: { visible: !isMonsterplant },
            status_item_list_monsterplant: { visible: isMonsterplant },
            'status_item_list_default/status_rarity_level': { visible: showsRarity, caption: rarityText },
            'status_item_list_monsterplant/status_rarity_level': { visible: showsRarity, caption: rarityText },
            growth_status_text: { visible: growing },
            growth_status_widget: {
                visible: growing,
                children: (
                    <CountdownWidget
                        seconds={info.remainingGrowingSeconds}
                        layout={{ position: 'absolute', left: 0, top: 0 }}
                    />
                ),
            },
            // The plaque's level, set only for 0 or more.
            rarity_item_overlay_widget: {
                children: (
                    <Box layout={{ position: 'absolute', left: 0, top: 0 }}>
                        <TemplateWindow
                            id="habbo-window-manager-com/rarity_item_overlay_preview_xml"
                            bindings={(info.rarityLevel >= 0) ? { level: { caption: String(info.rarityLevel) } } : undefined}
                        />
                    </Box>
                ),
            },
            petrespect_text: { visible: !isMonsterplant, caption: t('infostand.text.petrespect', '', { count: String(info.respect) }) },
            petrespect_icon: { visible: !isMonsterplant, asset: LayoutImage('habbo-room-ui-com/icon_petrespect.png') },
            age_text: { caption: t('pet.age', '', { age: String(info.age) }) },
            owner_text: { caption: t('infostand.text.petowner', '', { name: info.ownerName }) },
        } satisfies TemplateBindings);

        if (isMonsterplant) {
            state('wellbeing', info.remainingWellBeingSeconds, info.maxWellBeingSeconds, PET_WELLBEING_BAR_COLORS, formatSeconds(info.remainingWellBeingSeconds));
        } else {
            state('happiness', info.nutrition, info.maxNutrition, PET_HAPPINESS_BAR_COLORS);
            state('experience', info.experience, info.experienceRequiredToLevel, PET_EXPERIENCE_BAR_COLORS);
            state('energy', info.energy, info.maxEnergy, PET_ENERGY_BAR_COLORS);
        }
    }

    const arrange = ({ find, root }: TemplateWindows) => {
        // The respect icon sits 2 past its text.
        const respectText = find('petrespect_container/petrespect_text');

        if (respectText) find('petrespect_container/petrespect_icon')?.setX(respectText.x + respectText.width + 2);

        // The bar's bitmap takes the bar's size.
        if (info) {
            for (const key of (isMonsterplant ? MONSTERPLANT_STATES : DEFAULT_STATES)) {
                const bar = find(`status_${key}_bitmap`);

                bar?.setWidth(PET_BAR_WIDTH);
                bar?.setHeight(PET_BAR_HEIGHT);
            }
        }

        const buttons = find('button_list');

        if (buttons) {
            arrangeInfostandButtons(buttons, find, BUTTON_REGIONS, name => `btn_${name}`);
        }

        const list = find('infostand_element_list');
        const border = find('info_border');
        const window = root();

        if (!list || !border || !window || !buttons) return;

        list.setHeight(list.scrollableRegion.height);
        border.setHeight(list.height + BORDER_PADDING);
        window.setWidth(Math.max(border.width, buttons.width));
        window.setHeight(window.scrollableRegion.height);

        if (border.width < buttons.width) {
            border.setX(window.width - border.width);
            buttons.setX(0);
        } else {
            buttons.setX(window.width - buttons.width);
            border.setX(0);
        }
    };

    return (
        <TemplateWindow
            id="habbo-room-ui-com/pet_view"
            bindings={bindings}
            arrange={arrange}
            context={{ type: 'pet', name: info?.name.length ? info.name : name, figure, isOwnPet }}
        />
    );
};
