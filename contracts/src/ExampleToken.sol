// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;
import {ERC20} from "openzeppelin/token/ERC20/ERC20.sol";

/// @notice Disposable test asset. Deployment tooling restricts chains.
contract ExampleToken is ERC20 {
    constructor(address recipient) ERC20("Treasury Test Token", "TTEST") {
        require(block.chainid == 31337 || block.chainid == 11155111, "Unsupported chain");
        _mint(recipient, 1_000_000 ether);
    }
}
