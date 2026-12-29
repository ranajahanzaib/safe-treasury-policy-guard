// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;

struct AssetPolicy {
    bool enabled;
    uint256 maxTransaction;
    uint256 dailyCap;
    uint64 cooldown;
}

struct SpendingState {
    uint256 window;
    uint256 spent;
    uint256 lastSpend;
    bool hasSpent;
}

struct RecipientPolicy {
    bool allowed;
    bool capped;
    uint256 cap;
}

struct ModulePolicy {
    bool enabled;
}
