export enum RoomDoorModeEnum
{
    Open = 0,
    Locked = 1,
    Password = 2,
    Invisible = 3,
    /** The NUX lobby: only ambassadors, real noobs and room controllers may enter. */
    NoobLobby = 4,
    /**
     * Only the owner's friends may enter (`roomsettings.access_rights.friends`). 5 and 6 are not
     * door modes the client offers.
     */
    FriendsOnly = 7,
}
