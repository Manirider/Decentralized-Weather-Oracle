const hre = require("hardhat");

async function main() {
  const contractAddress = process.env.CONTRACT_ADDRESS;
  if (!contractAddress) {
    throw new Error(
      "CONTRACT_ADDRESS is not set. Add it to your .env file or pass it inline."
    );
  }

  const city = process.env.CITY || "London";

  const [signer] = await hre.ethers.getSigners();
  console.log("Requester   :", signer.address);
  console.log("Contract    :", contractAddress);
  console.log("City        :", city);

  const WeatherOracle = await hre.ethers.getContractFactory("WeatherOracle");
  const oracle = WeatherOracle.attach(contractAddress);

  console.log("\nSubmitting weather request…");
  const tx = await oracle.connect(signer).requestWeather(city);
  console.log("Tx hash     :", tx.hash);

  const receipt = await tx.wait();
  console.log("Confirmed in block", receipt.blockNumber);

  const event = receipt.logs
    .map((log) => {
      try { return oracle.interface.parseLog(log); }
      catch { return null; }
    })
    .find((e) => e?.name === "WeatherRequested");

  if (event) {
    console.log("\n─── WeatherRequested event ───");
    console.log("Request ID :", event.args.requestId);
    console.log("City       :", event.args.city);
    console.log("Requester  :", event.args.requester);
  }

  console.log("\nThe Chainlink oracle will now pick up the request and call fulfill().");
  console.log("Monitor the contract events or the subgraph for the WeatherReported callback.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
