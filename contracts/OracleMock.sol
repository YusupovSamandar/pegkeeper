// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./IOracle.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract OracleMock is IOracle, Ownable {
    uint256 private _price;

    constructor() Ownable(msg.sender) {
        _price = 1e18; // Default to 1.00
    }

    function update() external override {}

    function consult() external view override returns (uint256) {
        return _price;
    }

    function setPrice(uint256 price) external onlyOwner {
        _price = price;
    }
}
