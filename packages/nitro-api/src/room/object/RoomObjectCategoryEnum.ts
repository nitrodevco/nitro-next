/**
 * `Snowball` and `SnowSplash` are the snowwar game's objects, with the client's own ids.
 *
 * Not ported: the snowwar game engine, so nothing creates them.
 */
export enum RoomObjectCategoryEnum {
    Minimum = -2,
    Room = 0,
    Floor = 10,
    Wall = 20,
    Unit = 100,
    Cursor = 200,
    Snowball = 201,
    SnowSplash = 202,
}
