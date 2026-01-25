// SPDX-License-Identifier: GPL-3.0
pragma solidity ^0.8.20;

import "./core/Ownable.sol";
import "./core/IERC20.sol";
import "./core/SafeERC20.sol";
import "./Market.sol";
import "./PaxeerFactory.sol";

/**
 * @title FactoryManager
 * @notice Admin functions for managing PaxeerFactory and Markets
 */
contract FactoryManager is Ownable {
    using SafeERC20 for IERC20;

    // ═══════════════════════════════════════════════════════════════════════════
    // STATE
    // ═══════════════════════════════════════════════════════════════════════════

    PaxeerFactory public factory;
    address public treasury;
    uint256 public creationFee;

    // ═══════════════════════════════════════════════════════════════════════════
    // EVENTS
    // ═══════════════════════════════════════════════════════════════════════════

    event MarketPaused(address indexed market, bool isPaused);
    event FeesWithdrawn(address indexed market, address indexed to, uint256 amount);
    event TreasuryUpdated(address indexed newTreasury);
    event CreationFeeUpdated(uint256 newFee);
    event FactoryUpdated(address indexed newFactory);

    // ═══════════════════════════════════════════════════════════════════════════
    // ERRORS
    // ═══════════════════════════════════════════════════════════════════════════

    error InvalidMarket();
    error InvalidAddress();

    // ═══════════════════════════════════════════════════════════════════════════
    // CONSTRUCTOR
    // ═══════════════════════════════════════════════════════════════════════════

    constructor(address _factory, address _treasury) Ownable(msg.sender) {
        if (_factory == address(0) || _treasury == address(0)) revert InvalidAddress();
        factory = PaxeerFactory(_factory);
        treasury = _treasury;
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // MODIFIERS
    // ═══════════════════════════════════════════════════════════════════════════

    modifier validMarket(address market) {
        if (!factory.isMarket(market)) revert InvalidMarket();
        _;
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // MARKET ADMIN
    // ═══════════════════════════════════════════════════════════════════════════

    /**
     * @notice Pause or unpause a market
     */
    function pauseMarket(address market, bool isPaused) external onlyOwner validMarket(market) {
        Market(market).setPaused(isPaused);
        emit MarketPaused(market, isPaused);
    }

    /**
     * @notice Pause all markets
     */
    function pauseAllMarkets() external onlyOwner {
        address[] memory allMarkets = factory.getAllMarkets();
        for (uint256 i = 0; i < allMarkets.length; i++) {
            Market(allMarkets[i]).setPaused(true);
            emit MarketPaused(allMarkets[i], true);
        }
    }

    /**
     * @notice Unpause all markets
     */
    function unpauseAllMarkets() external onlyOwner {
        address[] memory allMarkets = factory.getAllMarkets();
        for (uint256 i = 0; i < allMarkets.length; i++) {
            Market(allMarkets[i]).setPaused(false);
            emit MarketPaused(allMarkets[i], false);
        }
    }

    /**
     * @notice Withdraw protocol fees from a market
     */
    function withdrawMarketFees(address market) external onlyOwner validMarket(market) {
        Market(market).withdrawProtocolFees(treasury);
    }

    /**
     * @notice Batch withdraw fees from multiple markets
     */
    function withdrawAllFees() external onlyOwner {
        address[] memory allMarkets = factory.getAllMarkets();
        for (uint256 i = 0; i < allMarkets.length; i++) {
            try Market(allMarkets[i]).withdrawProtocolFees(treasury) {} catch {}
        }
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // COLLATERAL MANAGEMENT
    // ═══════════════════════════════════════════════════════════════════════════

    /**
     * @notice Add accepted collateral token
     */
    function addCollateral(address token) external onlyOwner {
        factory.setAcceptedCollateral(token, true);
    }

    /**
     * @notice Remove accepted collateral token
     */
    function removeCollateral(address token) external onlyOwner {
        factory.setAcceptedCollateral(token, false);
    }

    /**
     * @notice Batch add collateral tokens
     */
    function addCollateralBatch(address[] calldata tokens) external onlyOwner {
        factory.setAcceptedCollateralBatch(tokens);
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // VIEW FUNCTIONS
    // ═══════════════════════════════════════════════════════════════════════════

    /**
     * @notice Get market info
     */
    function getMarketInfo(address market) external view validMarket(market) returns (
        string memory name,
        string memory symbol,
        uint256 price,
        address collateral,
        address creator
    ) {
        Market vm = Market(market);
        name = vm.name();
        symbol = vm.symbol();
        price = vm.getMarkPrice();
        collateral = address(vm.collateralToken());
        creator = vm.creator();
    }

    /**
     * @notice Get market stats
     */
    function getMarketStats(address market) external view validMarket(market) returns (
        uint256 price,
        uint256 totalLong,
        uint256 totalShort,
        uint256 openInterest,
        uint256 insurance,
        uint256 deposits
    ) {
        return Market(market).getMarketStats();
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // CONFIG
    // ═══════════════════════════════════════════════════════════════════════════

    function setTreasury(address _treasury) external onlyOwner {
        if (_treasury == address(0)) revert InvalidAddress();
        treasury = _treasury;
        emit TreasuryUpdated(_treasury);
    }

    function setCreationFee(uint256 _fee) external onlyOwner {
        creationFee = _fee;
        emit CreationFeeUpdated(_fee);
    }

    function setFactory(address _factory) external onlyOwner {
        if (_factory == address(0)) revert InvalidAddress();
        factory = PaxeerFactory(_factory);
        emit FactoryUpdated(_factory);
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // EMERGENCY
    // ═══════════════════════════════════════════════════════════════════════════

    /**
     * @notice Recover stuck tokens
     */
    function recoverTokens(address token, uint256 amount) external onlyOwner {
        IERC20(token).safeTransfer(treasury, amount);
    }

    /**
     * @notice Recover stuck ETH
     */
    function recoverETH() external onlyOwner {
        payable(treasury).transfer(address(this).balance);
    }

    receive() external payable {}
}
