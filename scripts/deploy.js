const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deployer account :", deployer.address);
  console.log("Account balance  :", (await hre.ethers.provider.getBalance(deployer.address)).toString());

  const LINK_TOKEN =
    process.env.LINK_TOKEN_ADDRESS ||
    "0x779877A7B0D9E8603169DdbD7836e478b4624789";

  const ORACLE_ADDRESS =
    process.env.CHAINLINK_ORACLE_ADDRESS ||
    "0x0000000000000000000000000000000000000000";

  const JOB_ID =
    process.env.CHAINLINK_JOB_ID ||
    "0x0000000000000000000000000000000000000000000000000000000000000000";

  const FEE = hre.ethers.parseEther("0.1");

  console.log("\nDeploying WeatherOracle…");

  const WeatherOracle = await hre.ethers.getContractFactory("WeatherOracle");
  const oracle = await WeatherOracle.deploy(LINK_TOKEN, ORACLE_ADDRESS, JOB_ID, FEE);
  await oracle.waitForDeployment();

  const address = await oracle.getAddress();

  console.log("WeatherOracle deployed to :", address);
  console.log("LINK token               :", LINK_TOKEN);
  console.log("Chainlink oracle         :", ORACLE_ADDRESS);
  console.log("Job ID                   :", JOB_ID);
  console.log("Fee (LINK)               :", hre.ethers.formatEther(FEE));

  if (hre.network.name !== "hardhat" && hre.network.name !== "localhost") {
    console.log("\n─── Etherscan verification command ───");
    console.log(
      `npx hardhat verify --network ${hre.network.name} ${address} ` +
      `"${LINK_TOKEN}" "${ORACLE_ADDRESS}" "${JOB_ID}" "${FEE}"`
    );
  }

  console.log("\nDone.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
