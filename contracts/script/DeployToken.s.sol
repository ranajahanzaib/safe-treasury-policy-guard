// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;
import {Script} from "forge-std/Script.sol";
import {ExampleToken} from "../src/ExampleToken.sol";

contract DeployToken is Script {
    function run() external returns (ExampleToken token) {
        require(block.chainid == 31337 || block.chainid == 11155111, "Unsupported chain");
        address recipient = vm.envAddress("TEST_TOKEN_RECIPIENT");
        vm.startBroadcast();
        token = new ExampleToken(recipient);
        vm.stopBroadcast();
    }
}
