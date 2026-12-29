// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;
import {Test} from "forge-std/Test.sol";
import {ExampleToken} from "../src/ExampleToken.sol";
import {Safe} from "safe/Safe.sol";
import {SafeProxy} from "safe/proxies/SafeProxy.sol";
import {Enum} from "safe/libraries/Enum.sol";
import {TreasuryPolicyGuard} from "../src/TreasuryPolicyGuard.sol";
import {AssetPolicy, RecipientPolicy, ModulePolicy} from "../src/PolicyTypes.sol";
import "../src/PolicyErrors.sol";

contract RejectEther {
    receive() external payable {
        revert();
    }
}

contract ReentrantRecipient {
    address public immutable callback;
    bytes4 public rejection;

    constructor(address callback_) {
        callback = callback_;
    }

    receive() external payable {
        (bool ok, bytes memory result) = callback.call(abi.encodeWithSignature("attemptNested()"));
        require(!ok, "Nested execution unexpectedly succeeded");
        if (result.length >= 4) rejection = bytes4(result);
    }
}

contract FalseToken {
    function transfer(address, uint256) external pure returns (bool) {
        return false;
    }
}

abstract contract SafeTestBase is Test {
    Safe safe;
    TreasuryPolicyGuard guard;
    address recipient = address(0xBEEF);
    uint256[3] keys;

    function singletonAddress() internal virtual returns (address) {
        return address(new Safe());
    }

    function setUp() public virtual {
        keys = [uint256(11), 22, 33];
        address[] memory owners = new address[](3);
        for (uint256 i; i < 3; i++) owners[i] = vm.addr(keys[i]);
        address singleton = singletonAddress();
        safe = Safe(payable(address(new SafeProxy(singleton))));
        safe.setup(owners, 2, address(0), "", address(0), address(0), 0, payable(address(0)));
        guard = new TreasuryPolicyGuard(address(safe));
        vm.deal(address(safe), 100 ether);
        execute(address(safe), 0, abi.encodeWithSignature("enableModule(address)", address(this)), 0);
        execute(address(safe), 0, abi.encodeWithSignature("setModuleGuard(address)", address(guard)), 0);
        execute(address(safe), 0, abi.encodeWithSignature("setGuard(address)", address(guard)), 0);
        execute(
            address(guard), 0, abi.encodeCall(guard.setAsset, (address(0), AssetPolicy(true, 2 ether, 5 ether, 60))), 0
        );
        execute(address(guard), 0, abi.encodeCall(guard.setRecipient, (recipient, RecipientPolicy(true, false, 0))), 0);
    }

    function execute(address to, uint256 value, bytes memory data, uint256 txGas) internal returns (bool) {
        return executeOp(to, value, data, txGas, Enum.Operation.Call, 0);
    }

    function executeOp(address to, uint256 value, bytes memory data, uint256 txGas, Enum.Operation op, uint256 price)
        internal
        returns (bool)
    {
        bytes32 hash =
            safe.getTransactionHash(to, value, data, op, txGas, 0, price, address(0), address(0), safe.nonce());
        (uint8 v1, bytes32 r1, bytes32 s1) = vm.sign(keys[0], hash);
        (uint8 v2, bytes32 r2, bytes32 s2) = vm.sign(keys[1], hash);
        bytes memory sig = vm.addr(keys[0]) < vm.addr(keys[1])
            ? abi.encodePacked(r1, s1, v1, r2, s2, v2)
            : abi.encodePacked(r2, s2, v2, r1, s1, v1);
        return safe.execTransaction(to, value, data, op, txGas, 0, price, address(0), payable(address(0)), sig);
    }

    function run(address to, uint256 value, bytes memory data, uint256 txGas) external returns (bool) {
        return execute(to, value, data, txGas);
    }
}

contract IntegrationTest is SafeTestBase {
    function testSpendCooldownAndRecovery() public {
        uint256 beforeBalance = recipient.balance;
        assertTrue(execute(recipient, 2 ether, "", 0));
        assertEq(recipient.balance, beforeBalance + 2 ether);
        vm.expectRevert(abi.encodeWithSelector(CooldownActive.selector, block.timestamp + 60));
        this.run(recipient, 1 ether, "", 0);
        vm.warp(vm.getBlockTimestamp() + 60);
        vm.expectRevert(abi.encodeWithSelector(TransactionLimit.selector, 3 ether, 2 ether));
        this.run(recipient, 3 ether, "", 0);
        vm.expectRevert(abi.encodeWithSelector(RecipientDenied.selector, address(0x123)));
        this.run(address(0x123), 1 ether, "", 0);
        assertTrue(execute(address(safe), 0, abi.encodeWithSignature("setGuard(address)", address(0)), 0));
    }

    function testUnauthorizedAndModule() public {
        vm.expectRevert(Unauthorized.selector);
        guard.setAsset(address(0), AssetPolicy(true, 1, 1, 0));
        vm.expectRevert(UnsupportedCall.selector);
        this.run(address(safe), 0, abi.encodeWithSignature("enableModule(address)", address(this)), 0);
    }

    function testModuleCoverage() public {
        vm.expectRevert(abi.encodeWithSelector(ModuleDenied.selector, address(this)));
        safe.execTransactionFromModule(recipient, 1 ether, "", Enum.Operation.Call);
        execute(address(guard), 0, abi.encodeCall(guard.setModule, (address(this), ModulePolicy(true))), 0);
        execute(address(guard), 0, abi.encodeCall(guard.setModuleAsset, (address(this), address(0), true, 1 ether)), 0);
        assertTrue(safe.execTransactionFromModule(recipient, 1 ether, "", Enum.Operation.Call));
        vm.expectRevert(UnsupportedCall.selector);
        safe.execTransactionFromModule(
            address(guard),
            0,
            abi.encodeCall(guard.setAsset, (address(0), AssetPolicy(true, 100 ether, 100 ether, 0))),
            Enum.Operation.Call
        );
        vm.expectRevert(UnsupportedCall.selector);
        safe.execTransactionFromModule(
            address(safe), 0, abi.encodeWithSignature("setGuard(address)", address(0)), Enum.Operation.Call
        );
        vm.expectRevert(abi.encodeWithSelector(CooldownActive.selector, vm.getBlockTimestamp() + 60));
        this.run(recipient, 1 ether, "", 0);
    }

    function testRecoveryWithDisabledPolicies() public {
        execute(recipient, 2 ether, "", 0);
        execute(address(guard), 0, abi.encodeCall(guard.setAsset, (address(0), AssetPolicy(false, 0, 0, 1 days))), 0);
        execute(address(guard), 0, abi.encodeCall(guard.setRecipient, (recipient, RecipientPolicy(false, false, 0))), 0);
        assertTrue(execute(address(safe), 0, abi.encodeWithSignature("setModuleGuard(address)", address(0)), 0));
        assertTrue(execute(address(safe), 0, abi.encodeWithSignature("setGuard(address)", address(0)), 0));
    }

    function testExistingAllowanceBypassesGuard() public {
        ExampleToken token = new ExampleToken(address(safe));
        // Model an allowance granted before the guard was installed.
        vm.prank(address(safe));
        token.approve(address(this), 1 ether);
        assertTrue(token.transferFrom(address(safe), recipient, 1 ether));
        assertEq(token.balanceOf(recipient), 1 ether);
        (, uint256 spent,,) = guard.spending(address(token));
        assertEq(spent, 0);
    }

    function testExecutionFailureReleasesReservation() public {
        address reject = address(new RejectEther());
        execute(address(guard), 0, abi.encodeCall(guard.setRecipient, (reject, RecipientPolicy(true, false, 0))), 0);
        assertFalse(execute(reject, 1 ether, "", 1));
        (, uint256 spent,, bool hasSpent) = guard.spending(address(0));
        assertEq(spent, 0);
        assertFalse(hasSpent);
        assertTrue(execute(recipient, 1 ether, "", 0));
    }

    function testStandardTokenTransfer() public {
        ExampleToken t = new ExampleToken(address(safe));
        execute(
            address(guard), 0, abi.encodeCall(guard.setAsset, (address(t), AssetPolicy(true, 10 ether, 20 ether, 0))), 0
        );
        assertTrue(execute(address(t), 0, abi.encodeCall(t.transfer, (recipient, 3 ether)), 0));
        assertEq(t.balanceOf(recipient), 3 ether);
        (, uint256 spent,,) = guard.spending(address(t));
        assertEq(spent, 3 ether);
    }

    function testFalseTokenIsNominalSuccess() public {
        address token = address(new FalseToken());
        execute(address(guard), 0, abi.encodeCall(guard.setAsset, (token, AssetPolicy(true, 10, 20, 0))), 0);
        assertTrue(execute(token, 0, abi.encodeWithSignature("transfer(address,uint256)", recipient, 7), 0));
        (, uint256 spent,,) = guard.spending(token);
        assertEq(spent, 7);
    }

    function attemptNested() external {
        safe.execTransactionFromModule(recipient, 1 ether, "", Enum.Operation.Call);
    }

    function testNestedModuleExecutionLocked() public {
        ReentrantRecipient target = new ReentrantRecipient(address(this));
        execute(
            address(guard), 0, abi.encodeCall(guard.setRecipient, (address(target), RecipientPolicy(true, false, 0))), 0
        );
        execute(address(guard), 0, abi.encodeCall(guard.setModule, (address(this), ModulePolicy(true))), 0);
        execute(address(guard), 0, abi.encodeCall(guard.setModuleAsset, (address(this), address(0), true, 2 ether)), 0);
        assertTrue(execute(address(target), 1 ether, "", 0));
        assertEq(target.rejection(), ExecutionLocked.selector);
        (, uint256 spent,,) = guard.spending(address(0));
        assertEq(spent, 1 ether);
    }

    function testDelegateAndRefundRejected() public {
        vm.expectRevert(UnsupportedOperation.selector);
        this.runOperation(address(guard), 0, "", Enum.Operation.DelegateCall, 0);
        vm.expectRevert(RefundForbidden.selector);
        this.runOperation(recipient, 1 ether, "", Enum.Operation.Call, 1);
    }

    function runOperation(address to, uint256 value, bytes memory data, Enum.Operation op, uint256 price)
        external
        returns (bool)
    {
        return executeOp(to, value, data, 100000, op, price);
    }

    function testMalformedTransferAndDelegatecall() public {
        vm.expectRevert(UnsupportedCall.selector);
        this.run(address(guard), 0, hex"a9059cbb", 0);
        vm.expectRevert(UnsupportedCall.selector);
        this.run(address(0x123), 0, hex"095ea7b3", 0);
    }

    function testGasTokenBenchmark() public {
        ExampleToken token = new ExampleToken(address(safe));
        execute(
            address(guard),
            0,
            abi.encodeCall(guard.setAsset, (address(token), AssetPolicy(true, 10 ether, 20 ether, 0))),
            0
        );
        uint256 snap = vm.snapshotState();
        execute(address(token), 0, abi.encodeCall(token.transfer, (recipient, 1 ether)), 0);
        uint256 guarded = vm.lastCallGas().gasTotalUsed;
        assertTrue(vm.revertToState(snap));
        execute(address(safe), 0, abi.encodeWithSignature("setGuard(address)", address(0)), 0);
        execute(address(token), 0, abi.encodeCall(token.transfer, (recipient, 1 ether)), 0);
        uint256 plain = vm.lastCallGas().gasTotalUsed;
        emit log_named_uint("Token guarded gas", guarded);
        emit log_named_uint("Token unguarded gas", plain);
        emit log_named_uint("Token incremental gas", guarded - plain);
    }

    function testGasBenchmark() public {
        execute(address(guard), 0, abi.encodeCall(guard.setModule, (address(this), ModulePolicy(true))), 0);
        execute(address(guard), 0, abi.encodeCall(guard.setModuleAsset, (address(this), address(0), true, 2 ether)), 0);
        uint256 snap = vm.snapshotState();
        execute(recipient, 1 ether, "", 0);
        uint256 guarded = vm.lastCallGas().gasTotalUsed;
        assertTrue(vm.revertToState(snap));
        execute(address(safe), 0, abi.encodeWithSignature("setGuard(address)", address(0)), 0);
        execute(recipient, 1 ether, "", 0);
        uint256 plain = vm.lastCallGas().gasTotalUsed;
        emit log_named_uint("Owner guarded gas", guarded);
        emit log_named_uint("Owner unguarded gas", plain);
        emit log_named_uint("Owner incremental gas", guarded - plain);
        assertTrue(safe.execTransactionFromModule(recipient, 1 ether, "", Enum.Operation.Call));
        uint256 moduleGuarded = vm.lastCallGas().gasTotalUsed;
        execute(address(safe), 0, abi.encodeWithSignature("setModuleGuard(address)", address(0)), 0);
        assertTrue(safe.execTransactionFromModule(recipient, 1 ether, "", Enum.Operation.Call));
        uint256 modulePlain = vm.lastCallGas().gasTotalUsed;
        emit log_named_uint("Module guarded gas", moduleGuarded);
        emit log_named_uint("Module unguarded gas", modulePlain);
        emit log_named_uint("Module incremental gas", moduleGuarded - modulePlain);
    }

    function testSharedPolicyVectors() public {
        string memory json = vm.readFile("../examples/policy-vectors.json");
        for (uint256 i; i < 4; i++) {
            uint256 snap = vm.snapshotState();
            string memory path = string.concat("[", vm.toString(i), "]");
            uint256 maximum = vm.parseJsonUint(json, string.concat(path, ".max"));
            uint256 daily = vm.parseJsonUint(json, string.concat(path, ".daily"));
            uint256 spent = vm.parseJsonUint(json, string.concat(path, ".spent"));
            uint256 amount = vm.parseJsonUint(json, string.concat(path, ".amount"));
            bool allowed = vm.parseJsonBool(json, string.concat(path, ".allowed"));
            execute(
                address(guard), 0, abi.encodeCall(guard.setAsset, (address(0), AssetPolicy(true, maximum, daily, 0))), 0
            );
            if (spent != 0) execute(recipient, spent, "", 0);
            (bool ok,) = address(this).call(abi.encodeCall(this.run, (recipient, amount, bytes(""), 0)));
            assertEq(ok, allowed);
            assertTrue(vm.revertToState(snap));
        }
    }

    function testDailyBoundary() public {
        execute(recipient, 2 ether, "", 0);
        vm.warp(vm.getBlockTimestamp() + 60);
        execute(recipient, 2 ether, "", 0);
        vm.warp(vm.getBlockTimestamp() + 60);
        execute(recipient, 1 ether, "", 0);
        vm.warp(vm.getBlockTimestamp() + 60);
        vm.expectRevert(abi.encodeWithSelector(DailyLimit.selector, 1, 0));
        this.run(recipient, 1, "", 0);
        vm.warp((vm.getBlockTimestamp() / 1 days + 1) * 1 days);
        assertTrue(execute(recipient, 1 ether, "", 0));
    }

    function testFuzzAmount(uint96 amount) public {
        if (amount > 2 ether) {
            vm.expectRevert(abi.encodeWithSelector(TransactionLimit.selector, uint256(amount), 2 ether));
            this.run(recipient, amount, "", 0);
        } else {
            assertTrue(execute(recipient, amount, "", 0));
        }
    }
}
