/**
 * The name a badge has in the asset collection of a furni that shows it, which the badge
 * visualizations look for once the logic has written it onto the model. The zoomed-out layer asks
 * for the same name with `_32` appended.
 */
export const getBadgeAssetName = (badgeId: string, groupBadge: boolean): string => `badge_${groupBadge ? 'group_' : ''}${badgeId}`;
