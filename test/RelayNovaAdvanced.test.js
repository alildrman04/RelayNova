const { expect } = require("chai");
const { ethers, fhevm } = require("hardhat");

describe("RelayNova - Advanced Tests", function () {
  let contract;
  let organizer, player1, player2, player3, player4;
  const ENTRY_FEE = ethers.parseEther("0.01");
  const DURATION = 3600;

  beforeEach(async function () {
    if (!fhevm.isMock) {
      throw new Error("This test must run in FHEVM mock environment");
    }

    await fhevm.initializeCLIApi();
    [organizer, player1, player2, player3, player4] = await ethers.getSigners();

    const Factory = await ethers.getContractFactory("RelayNova");
    const deployed = await Factory.deploy();
    await deployed.waitForDeployment();
    contract = deployed;
  });

  it("should handle maximum team count (6 teams)", async function () {
    const relayId = "max-teams-relay";
    const teamNames = [
      "Team 1",
      "Team 2",
      "Team 3",
      "Team 4",
      "Team 5",
      "Team 6",
    ];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    const retrievedNames = await contract.getReplicaTeamNames(relayId);
    expect(retrievedNames.length).to.equal(6);

    console.log("✅ Maximum 6 teams handled successfully");
  });

  it("should reject relay creation with more than 6 teams", async function () {
    const relayId = "too-many-teams";
    const teamNames = [
      "Team 1",
      "Team 2",
      "Team 3",
      "Team 4",
      "Team 5",
      "Team 6",
      "Team 7",
    ];

    await expect(
      contract.connect(organizer).createReplicaRelay(
        relayId,
        teamNames,
        ENTRY_FEE,
        DURATION
      )
    ).to.be.reverted;

    console.log("✅ Creation rejected with > 6 teams");
  });

  it("should reject relay creation with zero entry fee", async function () {
    const relayId = "zero-fee-relay";
    const teamNames = ["Team A", "Team B"];

    await expect(
      contract.connect(organizer).createReplicaRelay(
        relayId,
        teamNames,
        0, // Zero fee
        DURATION
      )
    ).to.be.reverted;

    console.log("✅ Zero entry fee rejected");
  });

  it("should handle getMyParticipation for non-participant", async function () {
    const relayId = "participation-test";
    const teamNames = ["Team X"];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    const participation = await contract.getMyParticipation(
      relayId,
      player1.address
    );

    expect(participation[0]).to.be.false; // exists = false

    console.log("✅ Non-participant check handled correctly");
  });

  it("should handle getMyParticipation for participant", async function () {
    const relayId = "participation-test-2";
    const teamNames = ["Team Y"];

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

    await contract.connect(player1).enterReplicaRelay(
      relayId,
      0,
      encrypted.handles[0],
      encrypted.inputProof,
      { value: ENTRY_FEE }
    );

    const participation = await contract.getMyParticipation(
      relayId,
      player1.address
    );

    expect(participation[0]).to.be.true; // exists = true
    expect(participation[1]).to.equal(0); // teamIndex = 0
    expect(participation[2]).to.be.false; // claimed = false

    console.log("✅ Participant info retrieved correctly");
  });

  it("should accumulate prize pool correctly with multiple entries", async function () {
    const relayId = "prize-pool-test";
    const teamNames = ["Team A", "Team B"];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    // Player 1 enters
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

    // Player 2 enters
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

    // Player 3 enters
    const encrypted3 = await fhevm
      .createEncryptedInput(await contract.getAddress(), player3.address)
      .add64(110n)
      .encrypt();

    await contract.connect(player3).enterReplicaRelay(
      relayId,
      1,
      encrypted3.handles[0],
      encrypted3.inputProof,
      { value: ENTRY_FEE }
    );

    const relay = await contract.getReplicaRelay(relayId);
    expect(relay.prizePool).to.equal(ENTRY_FEE * 3n);

    console.log("✅ Prize pool accumulated correctly");
  });

  it("should handle rapid sequential entries", async function () {
    const relayId = "rapid-entries";
    const teamNames = ["Speed Team"];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    const players = [player1, player2, player3, player4];
    const startTime = Date.now();

    for (const player of players) {
      const encrypted = await fhevm
        .createEncryptedInput(await contract.getAddress(), player.address)
        .add64(100n)
        .encrypt();

      await contract.connect(player).enterReplicaRelay(
        relayId,
        0,
        encrypted.handles[0],
        encrypted.inputProof,
        { value: ENTRY_FEE }
      );
    }

    const endTime = Date.now();
    const duration = endTime - startTime;

    const teamStats = await contract.getReplicaTeamStats(relayId);
    expect(teamStats[0].memberCount).to.equal(4);
    expect(duration).to.be.lessThan(15000); // Should complete in under 15s

    console.log(`✅ Rapid entries completed in ${duration}ms`);
  });

  it("should handle different entry fees for different relays", async function () {
    const relay1 = "low-fee-relay";
    const relay2 = "high-fee-relay";
    const teamNames = ["Team"];
    const lowFee = ethers.parseEther("0.001");
    const highFee = ethers.parseEther("0.1");

    await contract.connect(organizer).createReplicaRelay(
      relay1,
      teamNames,
      lowFee,
      DURATION
    );

    await contract.connect(organizer).createReplicaRelay(
      relay2,
      teamNames,
      highFee,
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
      { value: lowFee }
    );

    const encrypted2 = await fhevm
      .createEncryptedInput(await contract.getAddress(), player2.address)
      .add64(150n)
      .encrypt();

    await contract.connect(player2).enterReplicaRelay(
      relay2,
      0,
      encrypted2.handles[0],
      encrypted2.inputProof,
      { value: highFee }
    );

    const relayData1 = await contract.getReplicaRelay(relay1);
    const relayData2 = await contract.getReplicaRelay(relay2);

    expect(relayData1.entryFee).to.equal(lowFee);
    expect(relayData2.entryFee).to.equal(highFee);
    expect(relayData1.prizePool).to.equal(lowFee);
    expect(relayData2.prizePool).to.equal(highFee);

    console.log("✅ Different entry fees handled correctly");
  });

  it("should reject invalid team index", async function () {
    const relayId = "invalid-team-test";
    const teamNames = ["Team 1", "Team 2"];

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
        5, // Invalid team index (only 0-1 available)
        encrypted.handles[0],
        encrypted.inputProof,
        { value: ENTRY_FEE }
      )
    ).to.be.reverted;

    console.log("✅ Invalid team index rejected");
  });

  it("should handle getReplicaEntryCipher correctly", async function () {
    const relayId = "cipher-test";
    const teamNames = ["Cipher Team"];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    const encrypted = await fhevm
      .createEncryptedInput(await contract.getAddress(), player1.address)
      .add64(999n)
      .encrypt();

    await contract.connect(player1).enterReplicaRelay(
      relayId,
      0,
      encrypted.handles[0],
      encrypted.inputProof,
      { value: ENTRY_FEE }
    );

    const cipher = await contract.getReplicaEntryCipher(relayId, player1.address);
    expect(cipher).to.not.be.undefined;

    console.log("✅ Entry cipher retrieved correctly");
  });

  it("should verify relay state fields", async function () {
    const relayId = "state-test";
    const teamNames = ["State Team"];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    const relay = await contract.getReplicaRelay(relayId);

    expect(relay.organizer).to.equal(organizer.address);
    expect(relay.entryFee).to.equal(ENTRY_FEE);
    expect(relay.lockTime).to.be.greaterThan(0);
    expect(relay.prizePool).to.equal(0);
    expect(relay.cancelled).to.be.false;
    expect(relay.settled).to.be.false;
    expect(relay.winningTeam).to.equal(255); // TIE_SENTINEL
    expect(relay.publiclyDecryptable).to.be.false;

    console.log("✅ All relay state fields verified");
  });

  it("should track team stats initialization", async function () {
    const relayId = "stats-init-test";
    const teamNames = ["Stats Team 1", "Stats Team 2", "Stats Team 3"];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    const teamStats = await contract.getReplicaTeamStats(relayId);

    expect(teamStats.length).to.equal(3);
    for (let i = 0; i < 3; i++) {
      expect(teamStats[i].memberCount).to.equal(0);
      expect(teamStats[i].revealedTime).to.equal(0);
      expect(teamStats[i].totalTime).to.not.be.undefined; // euint64 initialized
    }

    console.log("✅ Team stats initialized correctly");
  });

  it("should verify contract address is valid", async function () {
    const address = await contract.getAddress();
    expect(address).to.be.properAddress;
    expect(address).to.not.equal(ethers.ZeroAddress);

    console.log("✅ Contract address is valid:", address);
  });

  it("should handle relay ID collision prevention", async function () {
    const relayId = "duplicate-id";
    const teamNames = ["Team A"];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    // Try to create with same ID
    await expect(
      contract.connect(organizer).createReplicaRelay(
        relayId,
        teamNames,
        ENTRY_FEE,
        DURATION
      )
    ).to.be.reverted;

    console.log("✅ Duplicate relay ID prevented");
  });

  it("should maintain encrypted state across multiple operations", async function () {
    const relayId = "persistence-test";
    const teamNames = ["Persistent Team"];

    await contract.connect(organizer).createReplicaRelay(
      relayId,
      teamNames,
      ENTRY_FEE,
      DURATION
    );

    // Multiple entries with different values
    const times = [100n, 200n, 150n];

    for (let i = 0; i < times.length; i++) {
      const player = [player1, player2, player3][i];
      const encrypted = await fhevm
        .createEncryptedInput(await contract.getAddress(), player.address)
        .add64(times[i])
        .encrypt();

      await contract.connect(player).enterReplicaRelay(
        relayId,
        0,
        encrypted.handles[0],
        encrypted.inputProof,
        { value: ENTRY_FEE }
      );
    }

    const teamStats = await contract.getReplicaTeamStats(relayId);
    expect(teamStats[0].memberCount).to.equal(3);
    expect(teamStats[0].totalTime).to.not.be.undefined; // Encrypted sum exists
    expect(teamStats[0].revealedTime).to.equal(0); // Not revealed yet

    console.log("✅ Encrypted state maintained across operations");
  });

  it("should verify gas efficiency for entry operations", async function () {
    const relayId = "gas-test";
    const teamNames = ["Gas Team"];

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

    const tx = await contract.connect(player1).enterReplicaRelay(
      relayId,
      0,
      encrypted.handles[0],
      encrypted.inputProof,
      { value: ENTRY_FEE }
    );

    const receipt = await tx.wait();
    const gasUsed = receipt.gasUsed;

    console.log(`✅ Entry operation gas used: ${gasUsed.toString()}`);
    expect(gasUsed).to.be.lessThan(5000000n); // Should be reasonable
  });
});
