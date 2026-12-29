// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;
import {Script} from "forge-std/Script.sol";
import {Safe} from "safe/Safe.sol";
import {SafeProxyFactory} from "safe/proxies/SafeProxyFactory.sol";
import {TreasuryPolicyGuard} from "../src/TreasuryPolicyGuard.sol";

contract Deploy is Script {
    function run() external returns (address safeAddress, address guardAddress) {
        require(block.chainid == 31337 || block.chainid == 11155111, "Unsupported chain");
        address[] memory owners = new address[](3);
        owners[0] = vm.envAddress("SAFE_OWNER_1");
        owners[1] = vm.envAddress("SAFE_OWNER_2");
        owners[2] = vm.envAddress("SAFE_OWNER_3");
        vm.startBroadcast();
        address singleton;
        SafeProxyFactory factory;
        if (block.chainid == 11155111) {
            factory = SafeProxyFactory(0x14F2982D601c9458F93bd70B218933A6f8165e7b);
            require(
                address(factory).codehash == 0x967dae4cda22b0c9ef7f31b010bdc1ceb0af9904b0c3dc060b5302e4c18a4529,
                "Factory code mismatch"
            );
            singleton = 0xFf51A5898e281Db6DfC7855790607438dF2ca44b;
            require(
                singleton.codehash == 0xdda019cbd7c867a533a2a86e5c53434fdc50b13122b5a5ddb4a8df61b31c20f2,
                "Safe code mismatch"
            );
        } else {
            singleton = address(new Safe());
            factory = new SafeProxyFactory();
        }
        bytes memory initializer =
            abi.encodeCall(Safe.setup, (owners, 2, address(0), "", address(0), address(0), 0, payable(address(0))));
        Safe safe = Safe(
            payable(address(
                    factory.createChainSpecificProxyWithNonce(singleton, initializer, vm.envUint("SAFE_SALT_NONCE"))
                ))
        );
        TreasuryPolicyGuard guard = new TreasuryPolicyGuard(address(safe));
        vm.stopBroadcast();
        return (address(safe), address(guard));
    }
}
