import { IOutgoingPacket } from '@nitrodevco/nitro-api';

import { ITurboCapability } from '../../incoming/Turbo/ITurboCapability';

export type TurboClientCapabilitiesComposerType = {
    capabilities: ITurboCapability[];
    /** This build's own name (the commit it was built from), which the server's `:about` shows. */
    build: string;
};

/**
 * Not Habbo's: asks a Turbo server for the protocol extensions this client understands. Any other
 * server ignores the unknown header and never answers, which is how the client knows to stay a
 * plain Habbo client. The request ends with the build's name, which the server keeps for the
 * session. See Turbo's `docs/client-capabilities.md`.
 */
export class TurboClientCapabilitiesComposer implements IOutgoingPacket<TurboClientCapabilitiesComposerType> {
    public constructor(private params: TurboClientCapabilitiesComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.capabilities.length,
            ...this.params.capabilities.flatMap(x => [ x.name, x.version ]),
            this.params.build,
        ];
    }
}
