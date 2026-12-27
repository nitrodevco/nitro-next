/**
 * The HC payday breakdown bubble (`ClubSpecialInfoBubbleView`, `club_center_special_info_xml`)
 * beside the club centre's post-it. Each text fills its first placeholder only, as AS3's
 * `String.replace` does.
 *
 * It sits right of the post-it, or left of it with the pointer turned right when the stage has no
 * room on the right. A press anywhere on it closes it (the payday link opens its help page first),
 * and so does a click anywhere else.
 */
import { IScrKickbackData } from '@nitrodevco/nitro-packets';

import { useTranslation } from '#base/context/system';
import { FloatingPopup, Region, TemplateWindow } from '#base/theme';
import { replaceFirst } from '#base/utils';

import { catalogTemplateId } from '../page/catalogTemplates';

/** Where the bubble goes, in stage coordinates, and which way its pointer faces. */
export interface ClubCenterBreakdownPlacement {
    x: number;
    y: number;
    pointer: 'left' | 'right';
}

export interface CatalogClubCenterBreakdownViewProps {
    kickback: IScrKickbackData;
    placement: ClubCenterBreakdownPlacement;
    onPaydayHelp: () => void;
    onClose: () => void;
}

export const CatalogClubCenterBreakdownView = ({ kickback, placement, onPaydayHelp, onClose }: CatalogClubCenterBreakdownViewProps) => {
    const t = useTranslation();

    const percent = Math.trunc(kickback.kickbackPercentage * 100);
    const factorPercent = t('hccenter.breakdown.paydayfactor.percent', '');
    const factor = factorPercent.length
        ? replaceFirst(replaceFirst(factorPercent, '%percent%', percent), '%multiplier%', kickback.kickbackPercentage)
        : replaceFirst(t('hccenter.breakdown.paydayfactor', 'hccenter.breakdown.paydayfactor'), '%percent%', kickback.kickbackPercentage);
    const actual = Math.trunc(((kickback.kickbackPercentage * kickback.totalCreditsSpent) + kickback.creditRewardForStreakBonus) * 100) / 100;
    const total = Math.trunc(((kickback.creditRewardForMonthlySpent + kickback.creditRewardForStreakBonus) * 100) / 100);

    return (
        <FloatingPopup
            x={placement.x}
            y={placement.y}
            onOutsideClick={onClose}
        >
            {/* The theme's bubble takes no handler from a binding, so a `Region` catches the press. */}
            <Region onPointerDown={onClose}>
                <TemplateWindow
                    id={catalogTemplateId('club_center_special_info_xml')}
                    bindings={{
                        '': { direction: placement.pointer },
                        info_creditsspent: { caption: replaceFirst(t('hccenter.breakdown.creditsspent', 'hccenter.breakdown.creditsspent'), '%credits%', kickback.totalCreditsSpent) },
                        info_factor: { caption: factor },
                        info_streakbonus: { caption: replaceFirst(t('hccenter.breakdown.streakbonus', 'hccenter.breakdown.streakbonus'), '%credits%', kickback.creditRewardForStreakBonus) },
                        info_total: { caption: replaceFirst(replaceFirst(t('hccenter.breakdown.total', 'hccenter.breakdown.total'), '%credits%', total), '%actual%', actual) },
                        // Opens the help page, and the press goes on to close the bubble.
                        special_infolink: { onPointerDown: onPaydayHelp },
                    }}
                />
            </Region>
        </FloatingPopup>
    );
};
