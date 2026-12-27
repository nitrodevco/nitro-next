// Body filled by hand: the packet sync must not replace it.
import { IObjectIdAndValuePair } from '../../Data/ObjectIdAndValuePairParser';
import { IWiredVariable } from './IWiredVariable';

export interface IVariableInfoAndHolders {
    variable: IWiredVariable;
    holders: IObjectIdAndValuePair[];
}
