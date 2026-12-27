/**
 * The avatar widget in a 90x120 box, facing south. The avatar renderer needs the gender as well as
 * the figure, so it is a prop.
 */
import { AvatarGenderType } from '@nitrodevco/nitro-api';

import { AvatarImage } from '#base/components';
import { Box } from '#base/theme';

import { useWiredDisabled, wiredDisabledAlpha } from './useWiredDisabled';

export interface WiredAvatarImageProps {
    figure: string;
    gender?: AvatarGenderType;
}

/** South, in the avatar widget's direction list. */
const DIRECTION_SOUTH = 3;

export const WiredAvatarImage = ({ figure, gender = AvatarGenderType.Male }: WiredAvatarImageProps) => {
    const disabled = useWiredDisabled();

    return (
        <Box
            alpha={wiredDisabledAlpha(disabled)}
            layout={{ position: 'relative', width: 90, height: 120, flexShrink: 0, overflow: 'hidden' }}
        >
            {!!figure.length && (
                <Box layout={{ position: 'absolute', left: 0, top: -10, width: 90, height: 130, justifyContent: 'center', alignItems: 'flex-end' }}>
                    <AvatarImage
                        figure={figure}
                        gender={gender}
                        direction={DIRECTION_SOUTH}
                    />
                </Box>
            )}
        </Box>
    );
};
