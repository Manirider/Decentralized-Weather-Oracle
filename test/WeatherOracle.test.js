const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("WeatherOracle", function () {
  let oracle;
  let linkToken;
  let owner, requester, attacker;

  const JOB_ID = ethers.encodeBytes32String("weather-api-v1");
  const FEE = ethers.parseEther("0.1");

  async function deployMockLink() {
    const Factory = await ethers.getContractFactory("MockLinkToken");
    const mock = await Factory.deploy();
    await mock.waitForDeployment();
    return mock;
  }

  async function requestAndGetId(city, sender) {
    const tx = await oracle.connect(sender).requestWeather(city);
    const receipt = await tx.wait();

    const parsed = receipt.logs
      .map((log) => {
        try { return oracle.interface.parseLog(log); }
        catch { return null; }
      })
      .find((e) => e?.name === "WeatherRequested");

    return parsed.args.requestId;
  }

  beforeEach(async function () {
    [owner, requester, attacker] = await ethers.getSigners();

    linkToken = await deployMockLink();

    const WeatherOracle = await ethers.getContractFactory("WeatherOracle");
    oracle = await WeatherOracle.deploy(
      await linkToken.getAddress(),
      owner.address,
      JOB_ID,
      FEE
    );
    await oracle.waitForDeployment();

    await linkToken.transfer(
      await oracle.getAddress(),
      ethers.parseEther("10")
    );
  });

  describe("requestWeather", function () {
    it("reverts with CityEmpty when city is an empty string", async function () {
      await expect(
        oracle.connect(requester).requestWeather("")
      ).to.be.revertedWithCustomError(oracle, "CityEmpty");
    });

    it("reverts with CityTooLong when city name exceeds 100 characters", async function () {
      const padded = "X".repeat(101);
      await expect(
        oracle.connect(requester).requestWeather(padded)
      ).to.be.revertedWithCustomError(oracle, "CityTooLong")
        .withArgs(101);
    });

    it("accepts a city name of exactly 100 characters", async function () {
      const maxCity = "A".repeat(100);
      await expect(
        oracle.connect(requester).requestWeather(maxCity)
      ).to.not.be.reverted;
    });

    it("emits WeatherRequested with the correct city and requester", async function () {
      const tx = oracle.connect(requester).requestWeather("London");
      await expect(tx)
        .to.emit(oracle, "WeatherRequested")
        .withArgs(
          (id) => typeof id === "string" && id.length > 0,
          "London",
          requester.address
        );
    });

    it("succeeds for a normal city like 'Tokyo'", async function () {
      await expect(
        oracle.connect(requester).requestWeather("Tokyo")
      ).to.not.be.reverted;
    });
  });

  describe("fulfill", function () {
    let requestId;

    beforeEach(async function () {
      requestId = await requestAndGetId("Berlin", requester);
    });

    it("stores the weather report correctly", async function () {
      await oracle.connect(owner).fulfill(requestId, 2173, "clear sky");

      const report = await oracle.weatherReports(requestId);
      expect(report.city).to.equal("Berlin");
      expect(report.temperature).to.equal(2173);
      expect(report.description).to.equal("clear sky");
      expect(report.requester).to.equal(requester.address);
      expect(report.timestamp).to.be.gt(0);
    });

    it("emits WeatherReported with matching arguments", async function () {
      await expect(oracle.connect(owner).fulfill(requestId, -500, "snow"))
        .to.emit(oracle, "WeatherReported")
        .withArgs(
          requestId,
          "Berlin",
          -500,
          "snow",
          (ts) => ts > 0n,
          requester.address
        );
    });

    it("increments reportCount by one", async function () {
      expect(await oracle.reportCount()).to.equal(0);
      await oracle.connect(owner).fulfill(requestId, 1500, "cloudy");
      expect(await oracle.reportCount()).to.equal(1);
    });

    it("handles negative temperatures correctly", async function () {
      await oracle.connect(owner).fulfill(requestId, -4025, "blizzard");
      const report = await oracle.weatherReports(requestId);
      expect(report.temperature).to.equal(-4025);
    });

    it("increments reportCount across multiple fulfillments", async function () {
      await oracle.connect(owner).fulfill(requestId, 2000, "sunny");
      expect(await oracle.reportCount()).to.equal(1);

      const secondId = await requestAndGetId("Paris", requester);
      await oracle.connect(owner).fulfill(secondId, 1800, "partly cloudy");
      expect(await oracle.reportCount()).to.equal(2);
    });

    it("reverts when called by a non-oracle address", async function () {
      await expect(
        oracle.connect(attacker).fulfill(requestId, 2000, "rain")
      ).to.be.reverted;
    });
  });

  describe("admin functions", function () {
    it("allows owner to update oracle address", async function () {
      await expect(
        oracle.connect(owner).setOracle(requester.address)
      ).to.not.be.reverted;
    });

    it("emits OracleUpdated when oracle is changed", async function () {
      await expect(oracle.connect(owner).setOracle(requester.address))
        .to.emit(oracle, "OracleUpdated")
        .withArgs(owner.address, requester.address);
    });

    it("prevents non-owner from updating oracle", async function () {
      await expect(
        oracle.connect(attacker).setOracle(attacker.address)
      ).to.be.reverted;
    });

    it("reverts setOracle with zero address", async function () {
      await expect(
        oracle.connect(owner).setOracle(ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(oracle, "ZeroAddress");
    });

    it("allows owner to update job ID and reflects in getter", async function () {
      const newJobId = ethers.encodeBytes32String("new-weather-job");
      await oracle.connect(owner).setJobId(newJobId);
      expect(await oracle.getJobId()).to.equal(newJobId);
    });

    it("emits JobIdUpdated when job ID is changed", async function () {
      const newJobId = ethers.encodeBytes32String("updated-job");
      await expect(oracle.connect(owner).setJobId(newJobId))
        .to.emit(oracle, "JobIdUpdated")
        .withArgs(JOB_ID, newJobId);
    });

    it("prevents non-owner from updating job ID", async function () {
      await expect(
        oracle.connect(attacker).setJobId(ethers.encodeBytes32String("x"))
      ).to.be.reverted;
    });

    it("allows owner to update fee and reflects in getter", async function () {
      const newFee = ethers.parseEther("0.25");
      await oracle.connect(owner).setFee(newFee);
      expect(await oracle.getFee()).to.equal(newFee);
    });

    it("emits FeeUpdated when fee is changed", async function () {
      const newFee = ethers.parseEther("0.5");
      await expect(oracle.connect(owner).setFee(newFee))
        .to.emit(oracle, "FeeUpdated")
        .withArgs(FEE, newFee);
    });

    it("prevents non-owner from updating fee", async function () {
      await expect(
        oracle.connect(attacker).setFee(ethers.parseEther("0.5"))
      ).to.be.reverted;
    });

    it("allows owner to withdraw LINK balance", async function () {
      const ownerBefore = await linkToken.balanceOf(owner.address);
      await oracle.connect(owner).withdrawLink();
      const ownerAfter = await linkToken.balanceOf(owner.address);
      expect(ownerAfter).to.be.gt(ownerBefore);
    });

    it("reverts withdrawLink when contract has no LINK", async function () {
      const WeatherOracle = await ethers.getContractFactory("WeatherOracle");
      const fresh = await WeatherOracle.deploy(
        await linkToken.getAddress(),
        owner.address,
        JOB_ID,
        FEE
      );
      await fresh.waitForDeployment();

      await expect(
        fresh.connect(owner).withdrawLink()
      ).to.be.revertedWithCustomError(fresh, "NoLinkBalance");
    });

    it("prevents non-owner from withdrawing LINK", async function () {
      await expect(
        oracle.connect(attacker).withdrawLink()
      ).to.be.reverted;
    });
  });

  describe("view helpers", function () {
    it("returns the configured job ID", async function () {
      expect(await oracle.getJobId()).to.equal(JOB_ID);
    });

    it("returns the configured fee", async function () {
      expect(await oracle.getFee()).to.equal(FEE);
    });

    it("returns the configured oracle address", async function () {
      expect(await oracle.getOracle()).to.equal(owner.address);
    });

    it("reportCount starts at zero", async function () {
      expect(await oracle.reportCount()).to.equal(0);
    });
  });
});
