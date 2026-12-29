// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;

import {AccessControl} from "openzeppelin/access/AccessControl.sol";
import {ITransactionGuard} from "safe/base/GuardManager.sol";
import {IModuleGuard} from "safe/base/ModuleManager.sol";
import {IERC165} from "safe/interfaces/IERC165.sol";
import {Enum} from "safe/libraries/Enum.sol";
import {AssetPolicy, SpendingState, RecipientPolicy, ModulePolicy} from "./PolicyTypes.sol";
import {PolicyEvents} from "./PolicyEvents.sol";
import "./PolicyErrors.sol";

/// @notice Experimental, unaudited guard for a dedicated Safe v1.5.0.
contract TreasuryPolicyGuard is AccessControl, ITransactionGuard, IModuleGuard, PolicyEvents {
    address public immutable safe;
    mapping(address => AssetPolicy) public assets;
    mapping(address => SpendingState) public spending;
    mapping(address => RecipientPolicy) public recipients;
    mapping(address => ModulePolicy) public modules;

    struct ModuleAsset {
        bool allowed;
        uint256 cap;
    }
    mapping(address => mapping(address => ModuleAsset)) public moduleAssets;

    struct Pending {
        bool active;
        bool ownerRoute;
        bool admin;
        address asset;
        address recipient;
        address module;
        uint256 amount;
        bytes32 id;
    }
    Pending private pending;

    constructor(address safe_) {
        if (block.chainid != 31337 && block.chainid != 11155111) revert UnsupportedChain();
        if (safe_ == address(0) || safe_.code.length == 0) revert InvalidAddress();
        safe = safe_;
        _grantRole(DEFAULT_ADMIN_ROLE, safe_);
    }

    modifier onlySafe() {
        if (msg.sender != safe) revert Unauthorized();
        _;
    }

    modifier policyAdmin() {
        if (msg.sender != safe || !pending.active || !pending.ownerRoute || !pending.admin) revert Unauthorized();
        _;
    }

    function grantRole(bytes32, address) public pure override {
        revert Unauthorized();
    }

    function revokeRole(bytes32, address) public pure override {
        revert Unauthorized();
    }

    function renounceRole(bytes32, address) public pure override {
        revert Unauthorized();
    }

    function setAsset(address asset, AssetPolicy calldata policy) external policyAdmin {
        assets[asset] = policy;
        emit AssetConfigured(asset, policy);
    }

    function setRecipient(address recipient, RecipientPolicy calldata policy) external policyAdmin {
        if (recipient == address(0) || recipient == safe || recipient == address(this)) revert InvalidAddress();
        recipients[recipient] = policy;
        emit RecipientConfigured(recipient, policy);
    }

    function setModule(address module, ModulePolicy calldata policy) external policyAdmin {
        if (module == address(0) || module == safe) revert InvalidAddress();
        modules[module] = policy;
        emit ModuleConfigured(module, policy);
    }

    function setModuleAsset(address module, address asset, bool allowed, uint256 cap) external policyAdmin {
        moduleAssets[module][asset] = ModuleAsset(allowed, cap);
        emit ModuleAssetConfigured(module, asset, allowed, cap);
    }

    function supportsInterface(bytes4 id) public view override(AccessControl, IERC165) returns (bool) {
        return id == type(ITransactionGuard).interfaceId || id == type(IModuleGuard).interfaceId
            || super.supportsInterface(id);
    }

    function checkTransaction(
        address to,
        uint256 value,
        bytes memory data,
        Enum.Operation operation,
        uint256,
        uint256,
        uint256 gasPrice,
        address,
        address payable,
        bytes memory,
        address
    ) external override onlySafe {
        if (gasPrice != 0) revert RefundForbidden();
        _before(to, value, data, operation, address(0), true);
    }

    function checkModuleTransaction(
        address to,
        uint256 value,
        bytes memory data,
        Enum.Operation operation,
        address module
    ) external override onlySafe returns (bytes32) {
        if (!modules[module].enabled) revert ModuleDenied(module);
        _before(to, value, data, operation, module, false);
        return pending.id;
    }

    function _before(
        address to,
        uint256 value,
        bytes memory data,
        Enum.Operation operation,
        address module,
        bool ownerRoute
    ) private {
        if (pending.active) revert ExecutionLocked();
        if (operation != Enum.Operation.Call) revert UnsupportedOperation();
        if (to == address(0)) revert InvalidAddress();
        if (ownerRoute && value == 0 && _adminCall(to, data)) {
            pending.active = true;
            pending.ownerRoute = true;
            pending.admin = true;
            return;
        }
        address asset;
        address recipient;
        uint256 amount;
        if (data.length == 0) {
            asset = address(0);
            recipient = to;
            amount = value;
        } else {
            if (value != 0 || data.length != 68 || bytes4(data) != 0xa9059cbb) revert UnsupportedCall();
            uint256 word;
            assembly ("memory-safe") {
                word := mload(add(data, 36))
                amount := mload(add(data, 68))
            }
            if (word >> 160 != 0) revert UnsupportedCall();
            asset = to;
            recipient = address(uint160(word));
        }
        if (
            recipient == address(0) || recipient == safe || recipient == address(this) || asset == safe
                || asset == address(this)
        ) revert InvalidAddress();
        AssetPolicy memory p = assets[asset];
        if (!p.enabled) revert AssetDisabled(asset);
        RecipientPolicy memory r = recipients[recipient];
        if (!r.allowed) revert RecipientDenied(recipient);
        if (amount > p.maxTransaction) revert TransactionLimit(amount, p.maxTransaction);
        if (r.capped && amount > r.cap) revert TransactionLimit(amount, r.cap);
        if (!ownerRoute) {
            ModuleAsset memory m = moduleAssets[module][asset];
            if (!m.allowed) revert ModuleDenied(module);
            if (amount > m.cap) revert TransactionLimit(amount, m.cap);
        }
        SpendingState storage s = spending[asset];
        uint256 day = block.timestamp / 1 days;
        if (s.window != day) {
            s.window = day;
            s.spent = 0;
        }
        uint256 remaining = s.spent >= p.dailyCap ? 0 : p.dailyCap - s.spent;
        if (amount > remaining) revert DailyLimit(amount, remaining);
        if (s.hasSpent && block.timestamp < s.lastSpend + p.cooldown) revert CooldownActive(s.lastSpend + p.cooldown);
        s.spent += amount;
        bytes32 id = keccak256(abi.encode(to, value, data, module, block.number));
        pending = Pending(true, ownerRoute, false, asset, recipient, module, amount, id);
    }

    function _adminCall(address to, bytes memory data) private view returns (bool) {
        if (data.length < 4) return false;
        bytes4 selector = bytes4(data);
        if (to == address(this)) {
            return selector == this.setAsset.selector || selector == this.setRecipient.selector
                || selector == this.setModule.selector || selector == this.setModuleAsset.selector;
        }
        if (to != safe) return false;
        // Removal only. Replacement requires a separate reviewed installation.
        if (
            (selector == bytes4(keccak256("setGuard(address)"))
                    || selector == bytes4(keccak256("setModuleGuard(address)"))) && data.length == 36
        ) {
            uint256 arg;
            assembly ("memory-safe") { arg := mload(add(data, 36)) }
            return arg == 0;
        }
        if (data.length == 36 && selector == bytes4(keccak256("changeThreshold(uint256)"))) return true;
        if (
            data.length == 68
                && (selector == bytes4(keccak256("disableModule(address,address)"))
                    || selector == bytes4(keccak256("addOwnerWithThreshold(address,uint256)")))
        ) return true;
        return data.length == 100
            && (selector == bytes4(keccak256("removeOwner(address,address,uint256)"))
                || selector == bytes4(keccak256("swapOwner(address,address,address)")));
    }

    function checkAfterExecution(bytes32, bool success) external override onlySafe {
        _after(success, true);
    }

    function checkAfterModuleExecution(bytes32 id, bool success) external override onlySafe {
        if (pending.id != id) revert InvalidLifecycle();
        _after(success, false);
    }

    function _after(bool success, bool ownerRoute) private {
        Pending memory p = pending;
        if (!p.active || p.ownerRoute != ownerRoute) revert InvalidLifecycle();
        delete pending;
        if (p.admin) return;
        SpendingState storage s = spending[p.asset];
        if (success) {
            s.lastSpend = block.timestamp;
            s.hasSpent = true;
            emit SpendFinalized(p.asset, p.recipient, p.amount, p.module);
        } else {
            s.spent -= p.amount;
            emit SpendFailed(p.asset, p.recipient, p.amount);
        }
    }
}
