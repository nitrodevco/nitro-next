// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** The three constants on the Flash result parser (`_-CW._-e1p`), named by the texts `SelfDonationTool` shows for them. */
export enum SelfDonationResultCode {
    /** `_-t1s`: `selfdonation.result.success` */
    Success = 0,
    /** `_-E14`: `selfdonation.result.not_allowed` */
    NotAllowed = 1,
    /** `_-Q2y`, and anything else: `selfdonation.result.failed` */
    Failed = 2,
}

export type SelfDonationResultMessageType = {
    resultCode: SelfDonationResultCode;
};

/**
 * The answer to `SelfDonateItemComposer`, for the sandbox-only tool that hands yourself furni
 * (`SelfDonationTool`). The packet tool files it under `Users/`.
 */
export class SelfDonationResultMessage implements IIncomingPacket<SelfDonationResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): SelfDonationResultMessageType {
        const resultCode: SelfDonationResultCode = wrapper.readInt();

        return { resultCode };
    }
}
