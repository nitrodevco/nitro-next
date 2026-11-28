// Body filled by hand from the packet generator output - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ClientHelloComposerType = {
    production: string;
    platform: string;
    clientPlatform: number;
    deviceCategory: number;
    /**
     * The features the client reads the newer packet layouts of (`ClientCapabilities.ts`), which
     * build 116 lists after the four values above as a count and the names. None leaves the hello
     * as every earlier client sends it.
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
