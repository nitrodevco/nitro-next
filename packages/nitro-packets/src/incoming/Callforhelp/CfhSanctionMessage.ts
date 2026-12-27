// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { CfhSanctionTypeDataParser, ICfhSanctionTypeData } from '../Data/CfhSanctionTypeDataParser';

export type CfhSanctionMessageType = {
    issueId: number;
    accountId: number;
    sanctionType: ICfhSanctionTypeData;
};

export class CfhSanctionMessage implements IIncomingPacket<CfhSanctionMessageType> {
    public parse(wrapper: IMessageDataWrapper): CfhSanctionMessageType {
        const issueId = wrapper.readInt();
        const accountId = wrapper.readInt();
        const sanctionType = CfhSanctionTypeDataParser(wrapper);

        return { issueId, accountId, sanctionType };
    }
}
