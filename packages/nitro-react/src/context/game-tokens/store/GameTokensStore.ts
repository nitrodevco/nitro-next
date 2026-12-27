/**
 * The snowwar game token offers for the games UI, one per known localization id
 * (`GET_SNOWWAR_TOKENS`, `...2`, `...3`). An offer under any other id is dropped, and a new message
 * replaces all three.
 *
 * An app-wide singleton: the offers outlive the catalogue window.
 */
import { createStore } from 'zustand';

export const GET_SNOWWAR_TOKENS = 'GET_SNOWWAR_TOKENS';
export const GET_SNOWWAR_TOKENS2 = 'GET_SNOWWAR_TOKENS2';
export const GET_SNOWWAR_TOKENS3 = 'GET_SNOWWAR_TOKENS3';

export const SNOWWAR_TOKEN_OFFER_IDS: readonly string[] = [ GET_SNOWWAR_TOKENS, GET_SNOWWAR_TOKENS2, GET_SNOWWAR_TOKENS3 ];

/**
 * An offer with no page, no product and no grid item, priced in credits and never giftable, whose
 * name and description are both `${<localizationId>}`.
 */
export interface GameTokensOffer {
    offerId: number;
    localizationId: string;
    priceInCredits: number;
    priceInActivityPoints: number;
    activityPointType: number;
}

type State = {
    /** By localization id. */
    offers: Record<string, GameTokensOffer>;
    /**
     * The offer waiting for the catalogue, whose window-scoped store holds the dialog, to open it
     * (`bridgeGameTokensPurchaseConfirmation`).
     */
    confirmationRequest: GameTokensOffer | undefined;
};

type Actions = {
    setGameTokensOffers: (offers: GameTokensOffer[]) => void;
    setConfirmationRequest: (confirmationRequest: GameTokensOffer | undefined) => void;
};

export type GameTokensStore = State & Actions;

export const createGameTokensStore = () => createStore<GameTokensStore>()(set => ({
    offers: {},
    confirmationRequest: undefined,
    setConfirmationRequest: confirmationRequest => set({ confirmationRequest }),
    setGameTokensOffers: (offers) => {
        const next: Record<string, GameTokensOffer> = {};

        for (const offer of offers) {
            if (SNOWWAR_TOKEN_OFFER_IDS.includes(offer.localizationId)) next[offer.localizationId] = offer;
        }

        set({ offers: next });
    },
}));

export const gameTokensStore = createGameTokensStore();
