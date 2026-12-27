import { Byte, Short } from '../utils';

/**
 * A composer. `compose` returns the values in wire order. The encoder writes a number as an int, a
 * boolean as a byte, a string length-prefixed and an `ArrayBuffer` as its bytes. The protocol's two
 * narrower ints are sent by wrapping the value: `new Short(contractType)`, `new Byte(nodeType)`. A
 * 64-bit value is two ints, see `WriteLong`.
 *
 * `_Params` names what the composer is built from (`OutgoingPacketConstructor`), for its reader: the
 * interface itself reads only `compose`.
 */
export interface IOutgoingPacket<_Params extends object> {
    compose(): (number | string | boolean | Byte | Short | ArrayBuffer)[];
}
