// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;

error Unauthorized();
error InvalidAddress();
error UnsupportedOperation();
error UnsupportedCall();
error RefundForbidden();
error ExecutionLocked();
error InvalidLifecycle();
error AssetDisabled(address asset);
error RecipientDenied(address recipient);
error TransactionLimit(uint256 amount, uint256 limit);
error DailyLimit(uint256 amount, uint256 remaining);
error CooldownActive(uint256 nextTime);
error ModuleDenied(address module);

error UnsupportedChain();
