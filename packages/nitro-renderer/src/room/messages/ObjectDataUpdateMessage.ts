import { IObjectData } from '@nitrodevco/nitro-api';

import { RoomObjectUpdateMessage } from './RoomObjectUpdateMessage';

/** Port of Flash `RoomObjectDataUpdateMessage`. */
export class ObjectDataUpdateMessage extends RoomObjectUpdateMessage {
    private _state: number;
    private _data: IObjectData | undefined;
    private _extra: number;

    constructor(state: number, data?: IObjectData, extra?: number) {
        super(undefined, undefined);

        // An `int` in Flash: the state `parseInt` reads off empty data (a furni's preview) is 0, not NaN.
        this._state = state | 0;
        this._data = data;
        // NaN is Flash's "no extra": the logic then leaves the stored one alone.
        this._extra = extra ?? NaN;
    }

    public get state(): number {
        return this._state;
    }

    public get data(): IObjectData | undefined {
        return this._data;
    }

    public get extra(): number {
        return this._extra;
    }
}
