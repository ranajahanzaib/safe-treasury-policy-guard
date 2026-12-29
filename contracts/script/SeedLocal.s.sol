// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;
import {Script} from "forge-std/Script.sol";
import {Safe} from "safe/Safe.sol";
import {Enum} from "safe/libraries/Enum.sol";
import {TreasuryPolicyGuard} from "../src/TreasuryPolicyGuard.sol";
import {ExampleToken} from "../src/ExampleToken.sol";
import {AssetPolicy, RecipientPolicy} from "../src/PolicyTypes.sol";

/// @notice Local Anvil only. Owner keys must belong to the disposable Safe.
contract SeedLocal is Script {
    Safe private safe;
    uint256 private key1;
    uint256 private key2;

    function run() external {
        require(block.chainid == 31337, "Local chain only");
        safe = Safe(payable(vm.envAddress("LOCAL_SAFE")));
        TreasuryPolicyGuard guard = TreasuryPolicyGuard(vm.envAddress("LOCAL_GUARD"));
        require(guard.safe() == address(safe), "Guard mismatch");
        key1 = vm.envUint("LOCAL_OWNER_KEY_1");
        key2 = vm.envUint("LOCAL_OWNER_KEY_2");
        address recipient = vm.envAddress("LOCAL_RECIPIENT");
        vm.startBroadcast();
        (bool funded,) = payable(address(safe)).call{value: 10 ether}("");
        require(funded, "Local funding failed");
        execute(address(safe), abi.encodeWithSignature("setModuleGuard(address)", address(guard)));
        execute(address(safe), abi.encodeWithSignature("setGuard(address)", address(guard)));
        execute(address(guard), abi.encodeCall(guard.setAsset, (address(0), AssetPolicy(true, 2 ether, 5 ether, 60))));
        execute(address(guard), abi.encodeCall(guard.setRecipient, (recipient, RecipientPolicy(true, false, 0))));
        ExampleToken token = new ExampleToken(address(safe));
        execute(
            address(guard), abi.encodeCall(guard.setAsset, (address(token), AssetPolicy(true, 10 ether, 20 ether, 0)))
        );
        vm.stopBroadcast();
    }

    function execute(address to, bytes memory data) private {
        bytes32 hash =
            safe.getTransactionHash(to, 0, data, Enum.Operation.Call, 0, 0, 0, address(0), address(0), safe.nonce());
        (uint8 v1, bytes32 r1, bytes32 s1) = vm.sign(key1, hash);
        (uint8 v2, bytes32 r2, bytes32 s2) = vm.sign(key2, hash);
        bytes memory signatures = vm.addr(key1) < vm.addr(key2)
            ? abi.encodePacked(r1, s1, v1, r2, s2, v2)
            : abi.encodePacked(r2, s2, v2, r1, s1, v1);
        require(
            safe.execTransaction(
                to, 0, data, Enum.Operation.Call, 0, 0, 0, address(0), payable(address(0)), signatures
            ),
            "Safe execution failed"
        );
    }
}
