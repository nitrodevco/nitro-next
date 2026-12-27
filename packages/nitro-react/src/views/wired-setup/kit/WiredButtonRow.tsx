import { ReactNode } from 'react';

import { WiredSimpleList } from './WiredSimpleList';
import { useWiredStyle } from './WiredStyleContext';

export interface WiredButtonRowProps {
    children?: ReactNode;
}

export const WiredButtonRow = ({ children }: WiredButtonRowProps) => {
    const style = useWiredStyle();

    return (
        <WiredSimpleList
            vertical={false}
            spacing={style.buttonRowSpacing}
        >
            {children}
        </WiredSimpleList>
    );
};
