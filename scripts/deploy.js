const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying RelayNova contract...");

  const RelayNova = await hre.ethers.getContractFactory("RelayNova");
  const relayNova = await RelayNova.deploy();

  await relayNova.waitForDeployment();

  const address = await relayNova.getAddress();
  console.log("✅ RelayNova deployed to:", address);

  // Log constants
  const minEntryFee = await relayNova.MIN_ENTRY_FEE();
  const minDuration = await relayNova.MIN_DURATION();
  const maxDuration = await relayNova.MAX_DURATION();
  const minTeams = await relayNova.MIN_TEAMS();
  const maxTeams = await relayNova.MAX_TEAMS();

  console.log("\n📊 Contract Constants:");
  console.log("- MIN_ENTRY_FEE:", hre.ethers.formatEther(minEntryFee), "ETH");
  console.log("- MIN_DURATION:", minDuration.toString(), "seconds");
  console.log("- MAX_DURATION:", maxDuration.toString(), "seconds");
  console.log("- MIN_TEAMS:", minTeams.toString());
  console.log("- MAX_TEAMS:", maxTeams.toString());

  console.log("\n💡 Next steps:");
  console.log("1. Update RELAY_NOVA_ADDRESS in frontend/src/constants/contracts.ts");
  console.log("2. Verify contract on Etherscan (optional)");
  console.log("3. Test frontend integration");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
