// SPDX-License-Identifier: MIT
pragma solidity 0.8.19;

import "@chainlink/contracts/src/v0.8/ChainlinkClient.sol";
import "@chainlink/contracts/src/v0.8/shared/access/ConfirmedOwner.sol";

contract WeatherOracle is ChainlinkClient, ConfirmedOwner {
    using Chainlink for Chainlink.Request;

    struct WeatherReport {
        string city;
        int256 temperature;
        string description;
        uint256 timestamp;
        address requester;
    }

    error CityEmpty();
    error CityTooLong(uint256 length);
    error ZeroAddress();
    error NoLinkBalance();
    error LinkTransferFailed();

    event WeatherRequested(
        bytes32 indexed requestId,
        string city,
        address indexed requester
    );

    event WeatherReported(
        bytes32 indexed requestId,
        string city,
        int256 temperature,
        string description,
        uint256 timestamp,
        address indexed requester
    );

    event OracleUpdated(
        address indexed previousOracle,
        address indexed newOracle
    );
    event JobIdUpdated(bytes32 previousJobId, bytes32 newJobId);
    event FeeUpdated(uint256 previousFee, uint256 newFee);

    bytes32 private _jobId;
    uint256 private _fee;

    mapping(bytes32 => WeatherReport) public weatherReports;
    mapping(bytes32 => string) private _requestIdToCity;
    mapping(bytes32 => address) private _requestIdToRequester;

    uint256 public reportCount;

    uint256 private constant MAX_CITY_LENGTH = 100;

    constructor(
        address linkToken,
        address oracle,
        bytes32 jobId,
        uint256 fee
    ) ConfirmedOwner(msg.sender) {
        setChainlinkToken(linkToken);
        setChainlinkOracle(oracle);
        _jobId = jobId;
        _fee = fee;
    }

    function requestWeather(
        string calldata city
    ) external returns (bytes32 requestId) {
        uint256 cityLen = bytes(city).length;
        if (cityLen == 0) revert CityEmpty();
        if (cityLen > MAX_CITY_LENGTH) revert CityTooLong(cityLen);

        Chainlink.Request memory req = buildChainlinkRequest(
            _jobId,
            address(this),
            this.fulfill.selector
        );

        req.add("city", city);

        requestId = sendChainlinkRequest(req, _fee);

        _requestIdToCity[requestId] = city;
        _requestIdToRequester[requestId] = msg.sender;

        emit WeatherRequested(requestId, city, msg.sender);
    }

    function fulfill(
        bytes32 requestId,
        int256 temperature,
        string calldata description
    ) external recordChainlinkFulfillment(requestId) {
        string memory city = _requestIdToCity[requestId];
        address requester = _requestIdToRequester[requestId];

        weatherReports[requestId] = WeatherReport({
            city: city,
            temperature: temperature,
            description: description,
            timestamp: block.timestamp,
            requester: requester
        });

        unchecked {
            reportCount++;
        }

        emit WeatherReported(
            requestId,
            city,
            temperature,
            description,
            block.timestamp,
            requester
        );

        delete _requestIdToCity[requestId];
        delete _requestIdToRequester[requestId];
    }

    function setOracle(address oracle) external onlyOwner {
        if (oracle == address(0)) revert ZeroAddress();
        address previous = this.getOracle();
        setChainlinkOracle(oracle);
        emit OracleUpdated(previous, oracle);
    }

    function setJobId(bytes32 jobId) external onlyOwner {
        bytes32 previous = _jobId;
        _jobId = jobId;
        emit JobIdUpdated(previous, jobId);
    }

    function setFee(uint256 fee) external onlyOwner {
        uint256 previous = _fee;
        _fee = fee;
        emit FeeUpdated(previous, fee);
    }

    function withdrawLink() external onlyOwner {
        LinkTokenInterface link = LinkTokenInterface(chainlinkTokenAddress());
        uint256 balance = link.balanceOf(address(this));
        if (balance == 0) revert NoLinkBalance();
        if (!link.transfer(msg.sender, balance)) revert LinkTransferFailed();
    }

    function getJobId() external view returns (bytes32) {
        return _jobId;
    }

    function getFee() external view returns (uint256) {
        return _fee;
    }

    function getOracle() external view returns (address) {
        return chainlinkOracleAddress();
    }
}
