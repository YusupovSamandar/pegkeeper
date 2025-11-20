// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "./IOracle.sol";
import "./Stablecoin.sol";
import "./Bond.sol";
import "./Share.sol";

contract Policy is Ownable {
    Stablecoin public sUSD;
    Bond public bond;
    Share public share;
    IOracle public oracle;

    uint256 public epoch;
    uint256 public lastEpochTime;
    uint256 public epochLength;
    
    uint256 public constant TARGET_PRICE = 1e18;
    uint256 public epsilon = 1e16; // 1%
    uint256 public maxExpansionPercent = 5e16; // 5%
    uint256 public maxDebtRatio = 50e16; // 50%
    
    bool public paused;

    event EpochEnded(uint256 indexed epoch, uint256 price, uint256 expansionAmount);
    event BondsBought(address indexed user, uint256 sUSDAmount, uint256 bondAmount);
    event BondsRedeemed(address indexed user, uint256 bondAmount, uint256 sUSDAmount);

    modifier notPaused() {
        require(!paused, "System is paused");
        _;
    }

    constructor(
        address _sUSD,
        address _bond,
        address _share,
        address _oracle,
        uint256 _epochLength
    ) Ownable(msg.sender) {
        sUSD = Stablecoin(_sUSD);
        bond = Bond(_bond);
        share = Share(_share);
        oracle = IOracle(_oracle);
        epochLength = _epochLength;
        lastEpochTime = block.timestamp;
    }

    function allocateSeigniorage() external notPaused {
        require(block.timestamp >= lastEpochTime + epochLength, "Epoch not elapsed");
        
        oracle.update();
        uint256 price = oracle.consult();
        
        if (price > TARGET_PRICE + epsilon) {
            // Expansion
            uint256 supply = sUSD.totalSupply();
            uint256 expansionAmount = (supply * (price - TARGET_PRICE)) / TARGET_PRICE;
            uint256 maxExpansion = (supply * maxExpansionPercent) / 1e18;
            
            if (expansionAmount > maxExpansion) {
                expansionAmount = maxExpansion;
            }
            
            if (expansionAmount > 0) {
                sUSD.mint(address(this), expansionAmount);
                // In a real system, this would go to Boardroom/Treasury. 
                // For this simple version, we just keep it or burn it? 
                // Requirement says: "transfer newly minted sUSD to treasury".
                // We'll transfer to owner() which acts as Treasury.
                sUSD.transfer(owner(), expansionAmount);
            }
            emit EpochEnded(epoch, price, expansionAmount);
        } else {
            emit EpochEnded(epoch, price, 0);
        }
        
        lastEpochTime = block.timestamp;
        epoch++;
    }

    function buyBonds(uint256 sUSDAmount) external notPaused {
        uint256 price = oracle.consult();
        require(price < TARGET_PRICE - epsilon, "Price not low enough");
        require(sUSDAmount > 0, "Amount must be > 0");
        
        // Bond Price = Price
        // Bonds = sUSDAmount / Price
        // Example: Price = 0.8. sUSD = 10. Bonds = 10 / 0.8 = 12.5
        uint256 bondAmount = (sUSDAmount * 1e18) / price;
        
        // Check debt ratio
        uint256 currentDebt = bond.totalSupply();
        uint256 maxDebt = (sUSD.totalSupply() * maxDebtRatio) / 1e18;
        require(currentDebt + bondAmount <= maxDebt, "Max debt ratio reached");

        sUSD.transferFrom(msg.sender, address(this), sUSDAmount);
        sUSD.burn(address(this), sUSDAmount);
        bond.mint(msg.sender, bondAmount);
        
        emit BondsBought(msg.sender, sUSDAmount, bondAmount);
    }

    function redeemBonds(uint256 bondAmount) external notPaused {
        uint256 price = oracle.consult();
        require(price > TARGET_PRICE, "Price must be > 1"); 
        require(bondAmount > 0, "Amount must be > 0");
        
        // 1 Bond = 1 sUSD
        bond.transferFrom(msg.sender, address(this), bondAmount);
        bond.burn(address(this), bondAmount);
        sUSD.mint(msg.sender, bondAmount);
        
        emit BondsRedeemed(msg.sender, bondAmount, bondAmount);
    }

    function setParameters(
        uint256 _epsilon,
        uint256 _maxExpansionPercent,
        uint256 _maxDebtRatio,
        uint256 _epochLength
    ) external onlyOwner {
        epsilon = _epsilon;
        maxExpansionPercent = _maxExpansionPercent;
        maxDebtRatio = _maxDebtRatio;
        epochLength = _epochLength;
    }

    function setPaused(bool _paused) external onlyOwner {
        paused = _paused;
    }
}
