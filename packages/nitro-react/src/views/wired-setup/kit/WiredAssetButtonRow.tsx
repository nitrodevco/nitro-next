/** A row of asset buttons. The caller says which one is down, with `selected` on the button's entry. */
import { Fragment } from 'react';

import { useWiredAssetButtonSize } from './useWiredAssetButtonSize';
import { WiredAlignRight } from './WiredAlignRight';
import { WiredAssetButton } from './WiredAssetButton';
import { WiredSimpleList } from './WiredSimpleList';
import { useWiredStyle } from './WiredStyleContext';
import { WiredVerticalSplitter } from './WiredVerticalSplitter';

export interface WiredAssetButtonParam {
    asset: string;
    /** A literal or `${key}`. */
    tooltip?: string;
    onPress: () => void;
    /** A vertical splitter as high as the button follows it. */
    followedBySplitter?: boolean;
    /** Takes the rest of the row and sits at its right end. */
    alignRight?: boolean;
    selected?: boolean;
    disabled?: boolean;
}

const WiredAssetButtonSplitter = ({ asset }: { asset: string }) => {
    const style = useWiredStyle();
    const { height } = useWiredAssetButtonSize(style, asset);

    return <WiredVerticalSplitter height={height} />;
};

export interface WiredAssetButtonRowProps {
    buttons: WiredAssetButtonParam[];
}

export const WiredAssetButtonRow = ({ buttons }: WiredAssetButtonRowProps) => {
    const style = useWiredStyle();

    return (
        <WiredSimpleList
            vertical={false}
            spacing={style.genericHorizontalSpacing}
        >
            {buttons.map((button, index) => {
                const element = (
                    <WiredAssetButton
                        asset={button.asset}
                        tooltip={button.tooltip}
                        selected={button.selected}
                        disabled={button.disabled}
                        onPress={button.onPress}
                    />
                );

                return (
                    <Fragment key={index}>
                        {button.alignRight ? <WiredAlignRight>{element}</WiredAlignRight> : element}
                        {button.followedBySplitter && <WiredAssetButtonSplitter asset={button.asset} />}
                    </Fragment>
                );
            })}
        </WiredSimpleList>
    );
};
