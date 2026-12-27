/**
 * The name a badge has in the asset collection of a furni that shows it, and what the badge
 * visualizations look for once the logic has written it onto the model - `getBadgeImageAssetName` and
 * `getGroupBadgeAssetName`. The zoomed-out layer asks for the same name with `_32` appended.
 */
export const getBadgeAssetName = (badgeId: string, groupBadge: boolean): string => `badge_${groupBadge ? 'group_' : ''}${badgeId}`;
