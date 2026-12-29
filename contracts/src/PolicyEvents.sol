// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;
import {AssetPolicy, RecipientPolicy, ModulePolicy} from "./PolicyTypes.sol";

interface PolicyEvents {
    event AssetConfigured(address indexed asset, AssetPolicy policy);
    event RecipientConfigured(address indexed recipient, RecipientPolicy policy);
    event ModuleConfigured(address indexed module, ModulePolicy policy);
    event ModuleAssetConfigured(address indexed module, address indexed asset, bool allowed, uint256 cap);
    event SpendFinalized(address indexed asset, address indexed recipient, uint256 amount, address indexed module);
    event SpendFailed(address indexed asset, address indexed recipient, uint256 amount);
}
