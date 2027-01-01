/** One of the avatars of the user's account. */
export interface IAccountAvatar {
    /** A positive number as text; `CreateAvatarResultMessage` sends a negative one for a failure. */
    id: string;
    name: string;
    figure: string;
}
