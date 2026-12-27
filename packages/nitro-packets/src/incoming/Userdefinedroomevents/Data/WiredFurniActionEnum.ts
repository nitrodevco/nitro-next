// Body filled by hand: the packet sync must not replace it.
/** Which section of a wired context follows; the members are named for the list each one carries. */
export enum WiredFurniActionEnum {
    RoomVariables = 0,
    FurniVariableInfo = 1,
    UserVariableInfo = 2,
    GlobalVariableInfo = 3,
    ReferenceVariables = 4,
    RulesetVariables = 5,
    ReferencePlaceholders = 6,
    TextPlaceholders = 7,
    VariableLeaderboard = 8,
    Groups = 9,
    WiredUiInputs = 10,
    ContextMenuOptions = 11,
    SpeechVisibility = 12,
    Effects = 13,
}
