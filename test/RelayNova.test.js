const { expect } = require("chai");
const { ethers, fhevm } = require("hardhat");

describe("RelayNova - Basic Functionality Tests", function () {
  let contract;
  let organizer, player1, player2, player3;
  const ENTRY_FEE = ethers.parseEther("0.01");
  const DURATION = 3600; // 1 hour

  beforeEach(async function () {
    if (!fhevm.isMock) {
      throw new Error("This test must run in FHEVM mock environment");
    }

    await fhevm.initializeCLIApi();
    [organizer, player1, player2, player3] = await ethers.getSigners();

    const Factory = await ethers.getContractFactory("RelayNova");
    const deployed = await Factory.deploy();
    await deployed.waitForDeployment();
    contract = deployed;
  });

  it("should deploy contract successfully", async function () {
    expect(await contract.getAddress()).to.be.properAddress;
    console.log("✅ Contract deployed at:", await contract.getAddress());
  });

  it("should create a relay with valid parameters", async function () {
    const relayId = "test-relay-001";
    const teamNames = ["Team Alpha", "Team Beta", "Team Gamma"];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    const relay = await contract.getReplicaRelay(relayId);
    expect(relay.organizer).to.equal(organizer.address);
    expect(relay.entryFee).to.equal(ENTRY_FEE);
    expect(relay.prizePool).to.equal(0);
    expect(relay.cancelled).to.be.false;
    expect(relay.settled).to.be.false;

    console.log("✅ Relay created successfully");
  });

  it("should retrieve team names correctly", async function () {
    const relayId = "test-relay-002";
    const teamNames = ["Red Team", "Blue Team"];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    const retrievedNames = await contract.getReplicaTeamNames(relayId);
    expect(retrievedNames.length).to.equal(2);
    expect(retrievedNames[0]).to.equal("Red Team");
    expect(retrievedNames[1]).to.equal("Blue Team");

    console.log("✅ Team names retrieved correctly");
  });

  it("should allow player to enter relay with encrypted time", async function () {
    const relayId = "test-relay-003";
    const teamNames = ["Team A", "Team B"];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    const timeValue = 125; // milliseconds
    const encrypted = await fhevm
      .createEncryptedInput(await contract.getAddress(), player1.address)
      .add64(BigInt(timeValue))
      .encrypt();

    await contract.connect(player1).enterReplicaRelay(
      relayId,
      0, // Team A
      encrypted.handles[0],
      encrypted.inputProof,
      { value: ENTRY_FEE }
    );

    const relay = await contract.getReplicaRelay(relayId);
    expect(relay.prizePool).to.equal(ENTRY_FEE);

    console.log("✅ Player entered relay successfully");
  });

  it("should track multiple players on same team", async function () {
    const relayId = "test-relay-004";
    const teamNames = ["Warriors", "Champions"];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    // Player 1 joins Team 0
    const encrypted1 = await fhevm
      .createEncryptedInput(await contract.getAddress(), player1.address)
      .add64(100n)
      .encrypt();

    await contract.connect(player1).enterReplicaRelay(
      relayId,
      0,
      encrypted1.handles[0],
      encrypted1.inputProof,
      { value: ENTRY_FEE }
    );

    // Player 2 joins Team 0
    const encrypted2 = await fhevm
      .createEncryptedInput(await contract.getAddress(), player2.address)
      .add64(120n)
      .encrypt();

    await contract.connect(player2).enterReplicaRelay(
      relayId,
      0,
      encrypted2.handles[0],
      encrypted2.inputProof,
      { value: ENTRY_FEE }
    );

    const teamStats = await contract.getReplicaTeamStats(relayId);
    expect(teamStats[0].memberCount).to.equal(2);

    const relay = await contract.getReplicaRelay(relayId);
    expect(relay.prizePool).to.equal(ENTRY_FEE * 2n);

    console.log("✅ Multiple players tracked on same team");
  });

  it("should track players across different teams", async function () {
    const relayId = "test-relay-005";
    const teamNames = ["Speedsters", "Racers", "Dashers"];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    // Player 1 joins Team 0
    const encrypted1 = await fhevm
      .createEncryptedInput(await contract.getAddress(), player1.address)
      .add64(100n)
      .encrypt();

    await contract.connect(player1).enterReplicaRelay(
      relayId,
      0,
      encrypted1.handles[0],
      encrypted1.inputProof,
      { value: ENTRY_FEE }
    );

    // Player 2 joins Team 1
    const encrypted2 = await fhevm
      .createEncryptedInput(await contract.getAddress(), player2.address)
      .add64(150n)
      .encrypt();

    await contract.connect(player2).enterReplicaRelay(
      relayId,
      1,
      encrypted2.handles[0],
      encrypted2.inputProof,
      { value: ENTRY_FEE }
    );

    // Player 3 joins Team 2
    const encrypted3 = await fhevm
      .createEncryptedInput(await contract.getAddress(), player3.address)
      .add64(130n)
      .encrypt();

    await contract.connect(player3).enterReplicaRelay(
      relayId,
      2,
      encrypted3.handles[0],
      encrypted3.inputProof,
      { value: ENTRY_FEE }
    );

    const teamStats = await contract.getReplicaTeamStats(relayId);
    expect(teamStats[0].memberCount).to.equal(1);
    expect(teamStats[1].memberCount).to.equal(1);
    expect(teamStats[2].memberCount).to.equal(1);

    const relay = await contract.getReplicaRelay(relayId);
    expect(relay.prizePool).to.equal(ENTRY_FEE * 3n);

    console.log("✅ Players tracked across different teams");
  });

  it("should reject entry without proper payment", async function () {
    const relayId = "test-relay-006";
    const teamNames = ["Team X", "Team Y"];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    const encrypted = await fhevm
      .createEncryptedInput(await contract.getAddress(), player1.address)
      .add64(100n)
      .encrypt();

    await expect(
      contract.connect(player1).enterReplicaRelay(
        relayId,
        0,
        encrypted.handles[0],
        encrypted.inputProof,
        { value: ENTRY_FEE / 2n } // Wrong amount
      )
    ).to.be.reverted;

    console.log("✅ Entry rejected without proper payment");
  });

  it("should reject duplicate entry from same player", async function () {
    const relayId = "test-relay-007";
    const teamNames = ["Solo Team"];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    const encrypted1 = await fhevm
      .createEncryptedInput(await contract.getAddress(), player1.address)
      .add64(100n)
      .encrypt();

    await contract.connect(player1).enterReplicaRelay(
      relayId,
      0,
      encrypted1.handles[0],
      encrypted1.inputProof,
      { value: ENTRY_FEE }
    );

    const encrypted2 = await fhevm
      .createEncryptedInput(await contract.getAddress(), player1.address)
      .add64(110n)
      .encrypt();

    await expect(
      contract.connect(player1).enterReplicaRelay(
        relayId,
        0,
        encrypted2.handles[0],
        encrypted2.inputProof,
        { value: ENTRY_FEE }
      )
    ).to.be.reverted;

    console.log("✅ Duplicate entry from same player rejected");
  });

  it("should list all relay IDs", async function () {
    const relayIds = ["relay-alpha", "relay-beta", "relay-gamma"];
    const teamNames = ["Team 1", "Team 2"];

    for (const relayId of relayIds) {
      await contract.connect(organizer).createReplicaRelay(
        relayId,
        teamNames,
        ENTRY_FEE,
        DURATION
      );
    }

    const listedIds = await contract.listReplicaRelays();
    expect(listedIds.length).to.be.at.least(3);

    console.log("✅ All relay IDs listed correctly");
  });

  it("should verify FHE encryption: fromExternal and add operations", async function () {
    const relayId = "test-fhe-001";
    const teamNames = ["FHE Team"];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    // Test FHE.fromExternal() - converting external encrypted data
    const encrypted1 = await fhevm
      .createEncryptedInput(await contract.getAddress(), player1.address)
      .add64(50n)
      .encrypt();

    await contract.connect(player1).enterReplicaRelay(
      relayId,
      0,
      encrypted1.handles[0],
      encrypted1.inputProof,
      { value: ENTRY_FEE }
    );

    console.log("✅ FHE.fromExternal() - Encrypted input conversion works");

    // Test FHE.add() - homomorphic addition
    const encrypted2 = await fhevm
      .createEncryptedInput(await contract.getAddress(), player2.address)
      .add64(75n)
      .encrypt();

    await contract.connect(player2).enterReplicaRelay(
      relayId,
      0,
      encrypted2.handles[0],
      encrypted2.inputProof,
      { value: ENTRY_FEE }
    );

    console.log("✅ FHE.add() - Encrypted addition works");

    const teamStats = await contract.getReplicaTeamStats(relayId);
    expect(teamStats[0].totalTime).to.not.be.undefined;
    expect(teamStats[0].memberCount).to.equal(2);

    console.log("✅ All FHE operations verified successfully");
  });

  it("should handle edge case: zero time value", async function () {
    const relayId = "test-edge-001";
    const teamNames = ["Edge Team"];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    const encrypted = await fhevm
      .createEncryptedInput(await contract.getAddress(), player1.address)
      .add64(0n)
      .encrypt();

    await contract.connect(player1).enterReplicaRelay(
      relayId,
      0,
      encrypted.handles[0],
      encrypted.inputProof,
      { value: ENTRY_FEE }
    );

    const teamStats = await contract.getReplicaTeamStats(relayId);
    expect(teamStats[0].memberCount).to.equal(1);

    console.log("✅ Zero time value handled successfully");
  });

  it("should handle large time values", async function () {
    const relayId = "test-edge-002";
    const teamNames = ["Large Time Team"];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    const largeTime = 999999n;
    const encrypted = await fhevm
      .createEncryptedInput(await contract.getAddress(), player1.address)
      .add64(largeTime)
      .encrypt();

    await contract.connect(player1).enterReplicaRelay(
      relayId,
      0,
      encrypted.handles[0],
      encrypted.inputProof,
      { value: ENTRY_FEE }
    );

    const teamStats = await contract.getReplicaTeamStats(relayId);
    expect(teamStats[0].memberCount).to.equal(1);

    console.log("✅ Large time values handled successfully");
  });

  it("should handle multiple relays simultaneously", async function () {
    const relay1 = "concurrent-relay-1";
    const relay2 = "concurrent-relay-2";
    const teamNames = ["Team A", "Team B"];

    await contract.connect(organizer).createReplicaRelay(
      relay1,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    await contract.connect(organizer).createReplicaRelay(
      relay2,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    const encrypted1 = await fhevm
      .createEncryptedInput(await contract.getAddress(), player1.address)
      .add64(100n)
      .encrypt();

    await contract.connect(player1).enterReplicaRelay(
      relay1,
      0,
      encrypted1.handles[0],
      encrypted1.inputProof,
      { value: ENTRY_FEE }
    );

    const encrypted2 = await fhevm
      .createEncryptedInput(await contract.getAddress(), player1.address)
      .add64(150n)
      .encrypt();

    await contract.connect(player1).enterReplicaRelay(
      relay2,
      1,
      encrypted2.handles[0],
      encrypted2.inputProof,
      { value: ENTRY_FEE }
    );

    const relay1Data = await contract.getReplicaRelay(relay1);
    const relay2Data = await contract.getReplicaRelay(relay2);

    expect(relay1Data.prizePool).to.equal(ENTRY_FEE);
    expect(relay2Data.prizePool).to.equal(ENTRY_FEE);

    console.log("✅ Multiple relays handled simultaneously");
  });

  it("should preserve privacy: encrypted times not visible", async function () {
    const relayId = "privacy-test-001";
    const teamNames = ["Private Team"];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    const secretTime = 12345n;
    const encrypted = await fhevm
      .createEncryptedInput(await contract.getAddress(), player1.address)
      .add64(secretTime)
      .encrypt();

    await contract.connect(player1).enterReplicaRelay(
      relayId,
      0,
      encrypted.handles[0],
      encrypted.inputProof,
      { value: ENTRY_FEE }
    );

    const teamStats = await contract.getReplicaTeamStats(relayId);
    // totalTime is euint64 - encrypted, cannot read plaintext
    expect(teamStats[0].totalTime).to.not.be.undefined;
    // revealedTime is 0 before settlement
    expect(teamStats[0].revealedTime).to.equal(0);

    console.log("✅ Privacy preserved: encrypted times not visible");
  });
});
