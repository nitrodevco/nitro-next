/**
 * The thumb that pops up over whoever just answered the room's question (`WordQuizWidget`): up for
 * an answer of 1, down otherwise.
 */
import { TemplateWindow } from '#base/theme';

export interface RoomQuizAnswerSignViewProps {
    /** True for a thumb up, false for a thumb down. */
    liked: boolean;
}

const LIKE_TEMPLATE = 'habbo-room-ui-com/wordquiz_like_xml';
const DISLIKE_TEMPLATE = 'habbo-room-ui-com/wordquiz_unlike_xml';

export const RoomQuizAnswerSignView = ({ liked }: RoomQuizAnswerSignViewProps) => <TemplateWindow id={liked ? LIKE_TEMPLATE : DISLIKE_TEMPLATE} />;
