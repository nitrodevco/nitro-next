/**
 * The vault (`EarningsView`): one row per reward category and a claim all button. A claim button is
 * disabled while its claim is out.
 *
 * Some rows are hidden for the window's life: `snowstorm_container` without `games_icon_enabled`,
 * `games_container` and `agency_container` without `wired.game_earnings`, and `wiredchest_container`
 * until a status has wired chest rewards. The window shrinks by each hidden row but keeps the top it
 * was centred at with all of them. A click on a row opens nothing, as in Flash.
 */
import { useState } from 'react';

import { claimEarnings } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { EARNINGS_ALL_CATEGORIES, EARNINGS_CLAIM_ALL_BUTTON, EARNINGS_REWARD_CATEGORIES, earningsCategoryValues, earningsClaimButtonName, useEarningsStore } from '#base/context/earnings';
import { useConfigBoolean } from '#base/context/system';
import { GetDesktopSize, TemplateBindings, TemplateWindow, useTemplateFrame } from '#base/theme';

/** The frame's full size, for centring it before any row is hidden. */
const FRAME_WIDTH = 422;
const FRAME_HEIGHT = 536;

/** The suffix of each amount's element name. */
const VALUE_SUFFIXES = { duckets: 'DucketValue', credits: 'CreditValue', products: 'ProductValue' } as const;

/** The categories with a row; `tutorial` and `roombundlesales` have none. */
const LAYOUT_ROWS: ReadonlySet<string> = new Set([ 'dailygift', 'games', 'wiredchest', 'achievements', 'marketplace', 'habboclub', 'levelprogression', 'donation', 'bonusbag', 'surprise', 'snowstorm', 'agency' ]);

/** The rows with a `<name>ProductValue`. */
const PRODUCT_ROWS: ReadonlySet<string> = new Set([ 'bonusbag', 'snowstorm' ]);

export interface EarningsViewProps {
    onClose: () => void;
}

export const EarningsView = ({ onClose }: EarningsViewProps) => {
    const { send } = useWebSocketContext();
    const values = useEarningsStore(x => x.values);
    const disabledElements = useEarningsStore(x => x.disabledElements);
    const wiredChestVisible = useEarningsStore(x => x.wiredChestVisible);
    const gamesIconEnabled = useConfigBoolean('games_icon_enabled');
    const gameEarningsEnabled = useConfigBoolean('wired.game_earnings');

    // Centred at the layout's full size, before any row is hidden.
    const [ position ] = useState(() => {
        const { width, height } = GetDesktopSize();

        return { x: Math.trunc((width - FRAME_WIDTH) / 2), y: Math.trunc((height - FRAME_HEIGHT) / 2) };
    });
    const frame = useTemplateFrame({ id: 'VaultBase', defaultPosition: position, rememberPosition: false, onClose });

    const bindings: TemplateBindings = {
        snowstorm_container: { visible: gamesIconEnabled },
        games_container: { visible: gameEarningsEnabled },
        agency_container: { visible: gameEarningsEnabled },
        wiredchest_container: { visible: wiredChestVisible },
        [EARNINGS_CLAIM_ALL_BUTTON]: {
            disabled: disabledElements[EARNINGS_CLAIM_ALL_BUTTON] === true,
            onPointerTap: () => claimEarnings(send, EARNINGS_CLAIM_ALL_BUTTON, EARNINGS_ALL_CATEGORIES),
        },
    };

    EARNINGS_REWARD_CATEGORIES.forEach((name, category) => {
        if (!LAYOUT_ROWS.has(name)) return;

        const amounts = earningsCategoryValues(values, category);
        const claimButton = earningsClaimButtonName(name);

        for (const [ kind, suffix ] of Object.entries(VALUE_SUFFIXES) as [ keyof typeof VALUE_SUFFIXES, string ][]) {
            if ((kind === 'products') && !PRODUCT_ROWS.has(name)) continue;

            bindings[`${name}${suffix}`] = { caption: String(amounts[kind]) };
        }

        bindings[claimButton] = {
            disabled: disabledElements[claimButton] === true,
            onPointerTap: () => claimEarnings(send, claimButton, category),
        };
    });

    return (
        <TemplateWindow
            id="habbo-catalog-com/vault_view_xml"
            frame={frame}
            bindings={bindings}
        />
    );
};
