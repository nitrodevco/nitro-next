/**
 * Wired contracts (`WiredContractController`): the rule editors of the contract windows, and the
 * element window that adds or edits one node of a rule.
 *
 * The rules live here, each rule and node with a `key`, so the element window writes into a rule of
 * the contract window without either holding the other. The contract's other fields are the contract
 * window's own form, read back when it saves.
 *
 * The reference server (turbo-cloud) implements none of the contract packets; Flash's behaviour is
 * the specification.
 */
import type { ITradeRequirementNode, ITradeRequirementRule, IWiredContractContents } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

export const WIRED_TRADE_RULE_MAX_NODES = 5;
export const WIRED_TRADE_RULE_LIST_MAX_RULES = 3;
export const WIRED_CONTRACT_ELEMENT_MAX_COINS = 100000;
export const WIRED_CONTRACT_ELEMENT_MAX_FURNI = 500;

export interface WiredTradeRuleNodeEdit {
    key: number;
    node: ITradeRequirementNode;
}

export interface WiredTradeRuleEdit {
    key: number;
    nodes: WiredTradeRuleNodeEdit[];
}

/** A node of a rule being edited, or a new node for it (`nodeKey` -1, `onAdd`). */
export interface WiredContractElementEdit {
    ruleKey: number;
    nodeKey: number;
    /** The node being edited; absent when adding. */
    node: ITradeRequirementNode | undefined;
}

type State = {
    /** The contract the server asked us to open, -1 when none is pending. */
    contractRequestedId: number;
    /** The contract window that is up, as the server delivered it. */
    contract: IWiredContractContents | undefined;
    /** The "you give" rules of payment and trade contracts. */
    contractGiveRules: WiredTradeRuleEdit[];
    /** The "you get" rule of trade and reward contracts. */
    contractGetRule: WiredTradeRuleEdit | undefined;
    contractElementEdit: WiredContractElementEdit | undefined;
};

type Actions = {
    setContractRequested: (contractId: number) => void;
    /** Opens the window for the contract's type, with its rules loaded. */
    openContract: (contents: IWiredContractContents) => void;
    closeContract: () => void;
    addContractGiveRule: () => void;
    removeContractGiveRule: (ruleKey: number) => void;
    addContractNode: (ruleKey: number, node: ITradeRequirementNode) => void;
    /** Nothing happens if the node is gone. */
    updateContractNode: (ruleKey: number, nodeKey: number, node: ITradeRequirementNode) => void;
    removeContractNode: (ruleKey: number, nodeKey: number) => void;
    setContractElementEdit: (edit: WiredContractElementEdit | undefined) => void;
};

export const WiredContractSliceInitialState: State = {
    contractRequestedId: -1,
    contract: undefined,
    contractGiveRules: [],
    contractGetRule: undefined,
    contractElementEdit: undefined,
};

export type WiredContractSlice = State & Actions;

/** Shared by rules and nodes. */
let uniqueKeyCounter = 0;

const nextKey = () => ++uniqueKeyCounter;

const copyNode = (node: ITradeRequirementNode): ITradeRequirementNode => ({ ...node, itemType: node.itemType ? { ...node.itemType } : undefined });

/** Each node is a deep copy. */
export const createWiredTradeRuleEdit = (rule: ITradeRequirementRule | undefined): WiredTradeRuleEdit => ({
    key: nextKey(),
    nodes: (rule?.nodes ?? []).map(node => ({ key: nextKey(), node: copyNode(node) })),
});

export const finalizeWiredTradeRule = (rule: WiredTradeRuleEdit | undefined): ITradeRequirementRule => ({ nodes: (rule?.nodes ?? []).map(edit => edit.node) });

/** The rules that have nodes. */
export const finalizeWiredTradeRules = (rules: WiredTradeRuleEdit[]): ITradeRequirementRule[] => rules.map(finalizeWiredTradeRule).filter(rule => rule.nodes.length > 0);

/** An empty list still gets one empty rule to fill. */
const createRuleList = (rules: ITradeRequirementRule[] | undefined): WiredTradeRuleEdit[] => {
    const source = (rules && rules.length) ? rules : [ { nodes: [] } ];

    return source.map(rule => createWiredTradeRuleEdit(rule));
};

/** Applies `update` to the rule with `ruleKey`, wherever it is. */
const mapRule = (x: State, ruleKey: number, update: (rule: WiredTradeRuleEdit) => WiredTradeRuleEdit): Partial<State> => {
    if (x.contractGetRule && (x.contractGetRule.key === ruleKey)) return { contractGetRule: update(x.contractGetRule) };

    if (!x.contractGiveRules.some(rule => rule.key === ruleKey)) return {};

    return { contractGiveRules: x.contractGiveRules.map(rule => ((rule.key === ruleKey) ? update(rule) : rule)) };
};

export const createWiredContractSlice: StateCreator<WiredContractSlice, [], [], WiredContractSlice> = set => ({
    ...WiredContractSliceInitialState,
    setContractRequested: contractRequestedId => set({ contractRequestedId }),
    openContract: contract => set({
        contractRequestedId: -1,
        contract,
        contractGiveRules: contract.definition.youGiveRule ? createRuleList(contract.definition.youGiveRule) : [],
        contractGetRule: contract.definition.youGetRule ? createWiredTradeRuleEdit(contract.definition.youGetRule) : undefined,
        contractElementEdit: undefined,
    }),
    closeContract: () => set({ contract: undefined, contractGiveRules: [], contractGetRule: undefined, contractElementEdit: undefined }),
    addContractGiveRule: () => set((x) => {
        if (x.contractGiveRules.length >= WIRED_TRADE_RULE_LIST_MAX_RULES) return x;

        return { contractGiveRules: [ ...x.contractGiveRules, createWiredTradeRuleEdit(undefined) ] };
    }),
    removeContractGiveRule: ruleKey => set(x => ({ contractGiveRules: x.contractGiveRules.filter(rule => rule.key !== ruleKey) })),
    addContractNode: (ruleKey, node) => set(x => mapRule(x, ruleKey, rule => ({ ...rule, nodes: [ ...rule.nodes, { key: nextKey(), node: copyNode(node) } ] }))),
    updateContractNode: (ruleKey, nodeKey, node) => set(x => mapRule(x, ruleKey, rule => ({ ...rule, nodes: rule.nodes.map(edit => ((edit.key === nodeKey) ? { key: nodeKey, node } : edit)) }))),
    removeContractNode: (ruleKey, nodeKey) => set(x => mapRule(x, ruleKey, rule => ({ ...rule, nodes: rule.nodes.filter(edit => edit.key !== nodeKey) }))),
    setContractElementEdit: contractElementEdit => set({ contractElementEdit }),
});
