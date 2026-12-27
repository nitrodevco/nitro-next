// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ClientHelloComposerType = {
    production: string;
    platform: string;
    clientPlatform: number;
    deviceCategory: number;
    /**
     * The features the client reads the newer packet layouts of (`ClientCapabilities.ts`), listed
     * after the four values above as a count and the names. None leaves the hello as every earlier
     * client sends it.
     */
    capabilities?: readonly string[];
};

export class ClientHelloComposer implements IOutgoingPacket<ClientHelloComposerType> {
    public constructor(private params: ClientHelloComposerType) { }

    public compose(): (number | string | boolean)[] {
        const capabilities = this.params.capabilities ?? [];

        return [
            this.params.production,
            this.params.platform,
            this.params.clientPlatform,
            this.params.deviceCategory,
            ...(capabilities.length ? [ capabilities.length, ...capabilities ] : []),
        ];
    }
}
