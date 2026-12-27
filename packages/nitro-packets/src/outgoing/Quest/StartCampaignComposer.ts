// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type StartCampaignComposerType = {
    campaignName: string;
};

export class StartCampaignComposer implements IOutgoingPacket<StartCampaignComposerType> {
    public constructor(private params: StartCampaignComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.campaignName,
        ];
    }
}
