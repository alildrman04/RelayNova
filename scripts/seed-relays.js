const hre = require("hardhat");

async function main() {
  console.log("🌱 Seeding RelayNova with demo data...\n");

  const RELAY_NOVA_ADDRESS = "0x86e7b131717E106dD0600aA2414eA3f3EF06eCa3";

  const RelayNova = await hre.ethers.getContractFactory("RelayNova");
  const relayNova = RelayNova.attach(RELAY_NOVA_ADDRESS);

  console.log("📍 Connected to RelayNova at:", RELAY_NOVA_ADDRESS);

  // Get signer
  const [signer] = await hre.ethers.getSigners();
  console.log("👤 Using account:", signer.address);

  const balance = await hre.ethers.provider.getBalance(signer.address);
  console.log("💰 Account balance:", hre.ethers.formatEther(balance), "ETH\n");

  // Demo relays to create
  const relays = [
    {
      id: "summer-sprint-2024",
      teamNames: ["Lightning Bolts", "Thunder Strikes", "Storm Chasers"],
      entryFee: hre.ethers.parseEther("0.001"),
      duration: 7 * 24 * 60 * 60, // 7 days
      name: "Summer Sprint Challenge 2024"
    },
    {
      id: "winter-relay-race",
      teamNames: ["Arctic Wolves", "Polar Bears"],
      entryFee: hre.ethers.parseEther("0.002"),
      duration: 3 * 24 * 60 * 60, // 3 days
      name: "Winter Relay Race"
    },
    {
      id: "charity-run-2024",
      teamNames: ["Team Alpha", "Team Beta", "Team Gamma", "Team Delta"],
      entryFee: hre.ethers.parseEther("0.0015"),
      duration: 14 * 24 * 60 * 60, // 14 days
      name: "Charity Run 2024"
    }
  ];

  console.log("🎯 Creating demo relays...\n");

  for (const relay of relays) {
    try {
      console.log(`Creating: ${relay.name}`);
      console.log(`- Relay ID: ${relay.id}`);
      console.log(`- Teams: ${relay.teamNames.join(", ")}`);
      console.log(`- Entry Fee: ${hre.ethers.formatEther(relay.entryFee)} ETH`);
      console.log(`- Duration: ${relay.duration / 86400} days`);

      const tx = await relayNova.createReplicaRelay(
        relay.id,
        relay.teamNames,
        relay.entryFee,
        relay.duration
      );

      console.log(`- Transaction hash: ${tx.hash}`);
      console.log("- Waiting for confirmation...");

      const receipt = await tx.wait();
      console.log(`✅ Relay created! Block: ${receipt.blockNumber}\n`);

    } catch (error) {
      if (error.message.includes("RelayExists")) {
        console.log(`⚠️  Relay "${relay.id}" already exists, skipping...\n`);
      } else {
        console.error(`❌ Error creating relay "${relay.id}":`, error.message, "\n");
      }
    }
  }

  // List all relays
  console.log("📋 Fetching all relays...");
  const allRelayIds = await relayNova.listReplicaRelays();
  console.log(`\n✅ Total relays on-chain: ${allRelayIds.length}`);

  if (allRelayIds.length > 0) {
    console.log("\n📊 Relay Details:");
    for (const relayId of allRelayIds) {
      const relayInfo = await relayNova.getReplicaRelay(relayId);
      const teamNames = await relayNova.getReplicaTeamNames(relayId);

      console.log(`\n🏁 Relay ID: ${relayId}`);
      console.log(`   Organizer: ${relayInfo[0]}`);
      console.log(`   Entry Fee: ${hre.ethers.formatEther(relayInfo[1])} ETH`);
      console.log(`   Lock Time: ${new Date(Number(relayInfo[2]) * 1000).toLocaleString()}`);
      console.log(`   Prize Pool: ${hre.ethers.formatEther(relayInfo[3])} ETH`);
      console.log(`   Teams: ${teamNames.join(", ")}`);
      console.log(`   Status: ${relayInfo[4] ? "Cancelled" : relayInfo[5] ? "Settled" : "Active"}`);
    }
  }

  console.log("\n✅ Seeding complete!");
  console.log("\n💡 Next steps:");
  console.log("1. Open frontend at http://localhost:8080/");
  console.log("2. Connect your wallet");
  console.log("3. View the created relays");
  console.log("4. Test joining a relay");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
