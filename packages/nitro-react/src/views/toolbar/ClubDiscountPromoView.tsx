import { useEffect, useState } from 'react';

import { requestClubExtendOfferFromPromo } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useQuestsStore } from '#base/context/quests';
import { useConfigBoolean } from '#base/context/system';
import { getPurseClubType, useOwnClubSubscription } from '#base/context/user';
import { Box, TemplateWindow, TemplateWindows } from '#base/theme';

/** The text's colour under the pointer. */
const TEXT_COLOR_HIGHLIGHT = 0xbae1f9;
const TEXT_COLOR_NORMAL = 0xffffff;

const ICON_STYLE_CLUB = '14';

/** The glint's bitmap. */
const GLINT_ASSET = 'habbo-toolbar-com-extend_hilite';
/** The glint bitmap's width. */
const GLINT_WIDTH = 46;
const GLINT_HEIGHT = 28;
/** The bar's width, which nothing resizes. */
const BAR_WIDTH = 192;
const BAR_HEIGHT = 44;
const GLINT_MOVE_AMOUNT = BAR_WIDTH - 7 - GLINT_WIDTH;
/** The glint starts this long after the bar is built. */
const GLINT_TRIGGER_DELAY = 15000;
/** Between the glint's steps, in milliseconds. */
const GLINT_STEP_DELAY = 25;
const GLINT_STEPS = 26;

/** Where the glint is at a step, and the part of the bitmap it draws. */
const glintAt = (step: number) => {
    // Flash window positions are integers.
    const x = Math.trunc(3 + ((step / 20) * GLINT_MOVE_AMOUNT));
    const width = (x > GLINT_MOVE_AMOUNT) ? (BAR_WIDTH - 4 - x) : GLINT_WIDTH;

    return { x, width, frame: { x: 0, y: 0, width, height: GLINT_HEIGHT } };
};

/**
 * The club discount bar under the purse (`ClubDiscountPromoExtension`), shown while a VIP membership
 * is expiring and `club.membership.extend.vip.promotion.enabled` is on. With under a day left it
 * goes when the membership does. It is detached while the VIP quests promo is docked. A click on the
 * text asks for the extension offer.
 *
 * A glint slides across the bar once, 15 s after it is built.
 */
export const ClubDiscountPromoView = () => {
    const enabled = useConfigBoolean('club.membership.extend.vip.promotion.enabled');
    const vipQuestsPromoAttached = useQuestsStore(x => x.vipQuestsPromoAttached);
    const subscription = useOwnClubSubscription();
    const minutesLeft = subscription.minutesUntilExpiration;
    // The countdown the bar was taken down for; a new subscription status brings it back.
    const [ expiredAt, setExpiredAt ] = useState<number | null>(null);

    useEffect(() => {
        if ((minutesLeft <= 0) || (minutesLeft >= 1440)) return;

        const timeout = setTimeout(() => setExpiredAt(minutesLeft), minutesLeft * 60 * 1000);

        return () => clearTimeout(timeout);
    }, [ minutesLeft ]);

    if (!enabled || vipQuestsPromoAttached || (expiredAt === minutesLeft) || !subscription.isExpiring || (getPurseClubType(subscription) !== 2)) return null;

    return <ClubDiscountPromoContent />;
};

const ClubDiscountPromoContent = () => {
    const { send } = useWebSocketContext();
    const [ hover, setHover ] = useState(false);
    // The step drawn; null while the glint is hidden.
    const [ glintStep, setGlintStep ] = useState<number | null>(null);

    useEffect(() => {
        let stepTimer: ReturnType<typeof setInterval> | undefined = undefined;

        // Each tick places the glint for the step it counts. The last step is cleared at once, so it
        // is never drawn.
        const trigger = setTimeout(() => {
            let ticks = 0;

            setGlintStep(0);

            stepTimer = setInterval(() => {
                ticks++;

                if (ticks < GLINT_STEPS) {
                    setGlintStep(ticks - 1);

                    return;
                }

                clearInterval(stepTimer);
                setGlintStep(null);
            }, GLINT_STEP_DELAY);
        }, GLINT_TRIGGER_DELAY);

        return () => {
            clearTimeout(trigger);
            clearInterval(stepTimer);
        };
    }, []);

    const glint = (glintStep !== null) ? glintAt(glintStep) : null;

    const arrange = ({ find }: TemplateWindows) => {
        if (glint) find('flashing_animation')?.setRectangle(glint.x, 3, glint.width, BAR_HEIGHT - 6);
    };

    return (
        <Box layout={{ marginTop: 2, flexShrink: 0 }}>
            <TemplateWindow
                id="habbo-toolbar-com/club_discount_promotion_xml"
                arrange={arrange}
                bindings={{
                    flashing_animation: { visible: !!glint, asset: GLINT_ASSET, frame: glint?.frame },
                    club_icon: { style: ICON_STYLE_CLUB },
                    promo_text: { caption: '${discount.bar.vip.expiring}', setCaptionAfterBuild: true, color: hover ? TEXT_COLOR_HIGHLIGHT : TEXT_COLOR_NORMAL },
                    promo_text_shadow: { caption: '${discount.bar.vip.expiring}' },
                    text_region: {
                        onPointerTap: () => requestClubExtendOfferFromPromo(send),
                        onPointerOver: () => setHover(true),
                        onPointerOut: () => setHover(false),
                    },
                }}
            />
        </Box>
    );
};
