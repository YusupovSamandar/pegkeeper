import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { anyValue } from "@nomicfoundation/hardhat-chai-matchers/withArgs";

describe("Algorithmic Stablecoin System", function () {
  let owner: any, user1: any, user2: any;
  let sUSD: any, bond: any, share: any, oracle: any, policy: any;

  beforeEach(async function () {
    [owner, user1, user2] = await ethers.getSigners();

    // Deploy Tokens
    const Stablecoin = await ethers.getContractFactory("Stablecoin");
    sUSD = await Stablecoin.deploy();

    const Bond = await ethers.getContractFactory("Bond");
    bond = await Bond.deploy();

    const Share = await ethers.getContractFactory("Share");
    share = await Share.deploy();

    // Mint initial supply to owner before transferring ownership
    await sUSD.mint(owner.address, ethers.parseEther("1000"));

    // Deploy Oracle
    const OracleMock = await ethers.getContractFactory("OracleMock");
    oracle = await OracleMock.deploy();

    // Deploy Policy
    const Policy = await ethers.getContractFactory("Policy");
    // epochLength = 60 seconds for testing
    policy = await Policy.deploy(await sUSD.getAddress(), await bond.getAddress(), await share.getAddress(), await oracle.getAddress(), 60);

    // Transfer ownership of tokens to Policy
    await sUSD.transferOwnership(await policy.getAddress());
    await bond.transferOwnership(await policy.getAddress());
    await share.transferOwnership(await policy.getAddress());
  });

  it("Should initialize correctly", async function () {
    expect(await sUSD.owner()).to.equal(await policy.getAddress());
    expect(await policy.epoch()).to.equal(0);
    expect(await sUSD.totalSupply()).to.equal(ethers.parseEther("1000"));
  });

  it("Should expand supply when price > 1.05", async function () {
    // Set price to 1.10
    await oracle.setPrice(ethers.parseEther("1.10"));

    // Advance time
    await time.increase(61);

    // Allocate Seigniorage
    await expect(policy.allocateSeigniorage())
      .to.emit(policy, "EpochEnded")
      .withArgs(0, ethers.parseEther("1.10"), anyValue);

    // Check supply increased
    // Supply: 1000. Price: 1.10. Delta: 0.10.
    // Expansion: 1000 * 0.10 = 100.
    // Max Expansion: 1000 * 0.05 = 50.
    // Should expand by 50.
    expect(await sUSD.totalSupply()).to.equal(ethers.parseEther("1050"));
    // Owner should receive the minted tokens
    expect(await sUSD.balanceOf(owner.address)).to.equal(ethers.parseEther("1050"));
  });

  it("Should allow buying bonds when price < 0.95", async function () {
    // Set price to 0.80
    await oracle.setPrice(ethers.parseEther("0.80"));

    // User1 buys bonds
    // Need to approve Policy to spend sUSD
    await sUSD.transfer(user1.address, ethers.parseEther("100"));
    await sUSD.connect(user1).approve(await policy.getAddress(), ethers.parseEther("100"));

    // Buy Bonds
    // 10 sUSD. Price 0.8. Bonds = 10 / 0.8 = 12.5
    await expect(policy.connect(user1).buyBonds(ethers.parseEther("10")))
      .to.emit(policy, "BondsBought")
      .withArgs(user1.address, ethers.parseEther("10"), ethers.parseEther("12.5"));

    expect(await bond.balanceOf(user1.address)).to.equal(ethers.parseEther("12.5"));
    expect(await sUSD.balanceOf(user1.address)).to.equal(ethers.parseEther("90"));
  });

  it("Should allow redeeming bonds when price > 1.00", async function () {
    // 1. Buy bonds first
    await oracle.setPrice(ethers.parseEther("0.80"));
    await sUSD.transfer(user1.address, ethers.parseEther("100"));
    await sUSD.connect(user1).approve(await policy.getAddress(), ethers.parseEther("100"));
    await policy.connect(user1).buyBonds(ethers.parseEther("10")); // Gets 12.5 bonds

    // 2. Price goes up to 1.05
    await oracle.setPrice(ethers.parseEther("1.05"));

    // 3. Redeem Bonds
    await bond.connect(user1).approve(await policy.getAddress(), ethers.parseEther("12.5"));
    await expect(policy.connect(user1).redeemBonds(ethers.parseEther("12.5")))
      .to.emit(policy, "BondsRedeemed")
      .withArgs(user1.address, ethers.parseEther("12.5"), ethers.parseEther("12.5"));

    // 1 Bond = 1 sUSD
    expect(await sUSD.balanceOf(user1.address)).to.equal(ethers.parseEther("102.5")); // 90 + 12.5
    expect(await bond.balanceOf(user1.address)).to.equal(0);
  });
});
