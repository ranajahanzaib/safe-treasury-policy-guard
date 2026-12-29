// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;
import {IntegrationTest} from "../test/Integration.t.sol";
import {Safe} from "safe/Safe.sol";

contract SepoliaForkTest is IntegrationTest {
    function setUp() public override {
        vm.createSelectFork(vm.envString("SEPOLIA_RPC_URL"), 0xbccfe2);
        assertEq(block.chainid, 11155111);
        super.setUp();
    }

    function singletonAddress() internal override returns (address singleton) {
        singleton = 0xFf51A5898e281Db6DfC7855790607438dF2ca44b;
        assertEq(singleton.codehash, 0xdda019cbd7c867a533a2a86e5c53434fdc50b13122b5a5ddb4a8df61b31c20f2);
        assertEq(Safe(payable(singleton)).VERSION(), "1.5.0");
    }
}
