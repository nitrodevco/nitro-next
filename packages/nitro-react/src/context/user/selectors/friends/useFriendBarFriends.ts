import { useUserStore } from '../../useUserStore';
import { useFriends } from './useFriends';

/**
 * The online friends the friend bar shows, in the order of `friendBarIds` (see `friendBarOrder`). A
 * group chat's entry (negative id) gets no tab.
 */
export const useFriendBarFriends = () => {
    const ids = useUserStore(x => x.friendBarIds);
    const friends = useFriends();

    return ids.map(id => friends[id]).filter(friend => !!friend && (friend.playerId > 0));
};
