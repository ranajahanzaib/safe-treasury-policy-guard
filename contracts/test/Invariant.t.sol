// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;
import {SafeTestBase} from "./Integration.t.sol";
import {ModulePolicy} from "../src/PolicyTypes.sol";
import {Enum} from "safe/libraries/Enum.sol";

contract BudgetInvariantTest is SafeTestBase {
    function setUp() public override {
        super.setUp();
        execute(address(guard), 0, abi.encodeCall(guard.setModule, (address(this), ModulePolicy(true))), 0);
        execute(address(guard), 0, abi.encodeCall(guard.setModuleAsset, (address(this), address(0), true, 2 ether)), 0);
        bytes4[] memory selectors = new bytes4[](1);
        selectors[0] = this.step.selector;
        targetContract(address(this));
        targetSelector(FuzzSelector({addr: address(this), selectors: selectors}));
    }

    function step(uint96 raw, uint8 elapsed, bool moduleRoute) external {
        vm.warp(vm.getBlockTimestamp() + uint256(elapsed));
        uint256 amount = uint256(raw) % (3 ether);
        if (moduleRoute) {
            try safe.execTransactionFromModule(recipient, amount, "", Enum.Operation.Call) {} catch {}
        } else {
            try this.run(recipient, amount, "", 0) {} catch {}
        }
    }

    function invariant_sharedDailyBudget() public view {
        (, uint256 spent,,) = guard.spending(address(0));
        assertLe(spent, 5 ether);
    }
}
