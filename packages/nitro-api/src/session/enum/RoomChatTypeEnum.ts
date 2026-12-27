/**
 * The kind of bubble a chat message renders as, the `CHAT_TYPE_*` values of `RoomSessionChatEvent`.
 * Checked against that class by `scripts/drift/enums.py`.
 */
export enum RoomChatTypeEnum {
    Speak = 0,
    Whisper = 1,
    Shout = 2,
    Respect = 3,
    PetRespect = 4,
    HandItem = 5,
    PetTreat = 6,
    PetRevive = 7,
    PetRebreed = 8,
    PetSpeed = 9,
    MuteRemaining = 10,
    Ping = 11,
    SpecialSystem = 12,
}
