// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/// @title ReentrancyGuard
abstract contract ReentrancyGuard {
    uint256 private constant NOT_ENTERED = 1;
    uint256 private constant ENTERED = 2;
    uint256 private _status;

    constructor() {
        _status = NOT_ENTERED;
    }

    modifier nonReentrant() {
        require(_status != ENTERED, "ReentrancyGuard: reentrant call");
        _status = ENTERED;
        _;
        _status = NOT_ENTERED;
    }
}

/// @title Ownable
abstract contract Ownable {
    address private _owner;

    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    constructor() {
        _transferOwnership(msg.sender);
    }

    modifier onlyOwner() {
        require(_owner == msg.sender, "Ownable: caller is not the owner");
        _;
    }

    function owner() external view returns (address) {
        return _owner;
    }

    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Ownable: new owner is the zero address");
        _transferOwnership(newOwner);
    }

    function _transferOwnership(address newOwner) private {
        address oldOwner = _owner;
        _owner = newOwner;
        emit OwnershipTransferred(oldOwner, newOwner);
    }
}

/// @title Pausable
abstract contract Pausable is Ownable {
    bool private _paused;

    event Paused(address indexed account);
    event Unpaused(address indexed account);

    constructor() {
        _paused = false;
    }

    modifier whenNotPaused() {
        require(!_paused, "Pausable: paused");
        _;
    }

    modifier whenPaused() {
        require(_paused, "Pausable: not paused");
        _;
    }

    function paused() external view returns (bool) {
        return _paused;
    }

    function pause() external onlyOwner whenNotPaused {
        _paused = true;
        emit Paused(msg.sender);
    }

    function unpause() external onlyOwner whenPaused {
        _paused = false;
        emit Unpaused(msg.sender);
    }
}

/// @title IUniswapV2Router02
interface IUniswapV2Router02 {
    function swapExactETHForTokens(
        uint256 amountOutMin,
        address[] calldata path,
        address to,
        uint256 deadline
    ) external payable returns (uint256[] memory amounts);

    function WETH() external pure returns (address);
}

/// @title BatchSwap
/// @notice Batches swap requests to reduce MEV attack surface
contract BatchSwap is ReentrancyGuard, Pausable {

    struct SwapRequest {
        address user;
        address tokenOut;
        uint256 amountIn;
        uint256 minAmountOut;
        uint256 timestamp;
        uint256 blockNum;
    }

    // Immutable variables
    IUniswapV2Router02 public immutable uniswapRouter;

    // State variables
    SwapRequest[] private _currentBatch;
    mapping(address => uint256) private _userPendingAmount;
    mapping(address => bool) private _allowedTokens;
    bool private _allowlistEnabled;

    // Public state
    uint256 public batchDuration;
    uint256 public batchDeadline;
    uint256 public batchId;

    // Constants
    uint256 private constant MAX_BATCH_SIZE = 20;
    uint256 private constant MIN_SWAP_AMOUNT = 1e15; // 0.001 ETH
    uint256 private constant MAX_SWAP_AMOUNT = 1e20; // 100 ETH
    uint256 private constant MIN_BATCH_DURATION = 10;
    uint256 private constant MAX_BATCH_DURATION = 300;
    uint256 private constant SWAP_DEADLINE_BUFFER = 300;
    uint256 private constant MIN_GAS_RESERVE = 100000;

    // Events
    event SwapSubmitted(
        address indexed user,
        address indexed tokenOut,
        uint256 indexed batchId,
        uint256 amountIn,
        uint256 timestamp
    );

    event BatchExecuted(
        uint256 indexed batchId,
        uint256 indexed totalSwaps,
        uint256 indexed successfulSwaps,
        uint256 timestamp
    );

    event SwapCompleted(
        address indexed user,
        address indexed tokenOut,
        uint256 amountIn,
        uint256 amountOut
    );

    event SwapFailed(
        address indexed user,
        uint256 indexed batchId,
        uint256 amountRefunded
    );

    event EmergencyWithdraw(
        address indexed user,
        uint256 indexed amount,
        uint256 indexed timestamp
    );

    event BatchDurationUpdated(
        uint256 indexed oldDuration,
        uint256 indexed newDuration,
        address indexed updatedBy
    );

    event AllowlistStatusChanged(
        bool indexed enabled,
        address indexed changedBy
    );

    event TokenAllowlistUpdated(
        address indexed token,
        bool indexed allowed,
        address indexed updatedBy
    );

    /// @notice Constructor
    /// @param _uniswapRouter Uniswap V2 Router address
    constructor(address _uniswapRouter) {
        require(_uniswapRouter != address(0), "Invalid router");
        uniswapRouter = IUniswapV2Router02(_uniswapRouter);
        batchDuration = 30;
        batchDeadline = block.timestamp + batchDuration;
        batchId = 1;
        _allowlistEnabled = false;
    }

    /// @notice Submit swap to batch
    /// @param tokenOut Token to receive
    /// @param minAmountOut Minimum tokens expected
    function submitSwap(
        address tokenOut,
        uint256 minAmountOut
    ) external payable whenNotPaused nonReentrant {
        require(msg.value >= MIN_SWAP_AMOUNT, "Amount too small");
        require(msg.value <= MAX_SWAP_AMOUNT, "Amount too large");
        require(tokenOut != address(0), "Invalid token");
        require(minAmountOut > 0, "Invalid min amount");
        require(_currentBatch.length < MAX_BATCH_SIZE, "Batch full");

        if (_allowlistEnabled) {
            require(_allowedTokens[tokenOut], "Token not allowed");
        }

        _userPendingAmount[msg.sender] += msg.value;

        _currentBatch.push(
            SwapRequest({
                user: msg.sender,
                tokenOut: tokenOut,
                amountIn: msg.value,
                minAmountOut: minAmountOut,
                timestamp: block.timestamp,
                blockNum: block.number
            })
        );

        emit SwapSubmitted(
            msg.sender,
            tokenOut,
            batchId,
            msg.value,
            block.timestamp
        );
    }

    /// @notice Execute batch swaps
    function executeBatch() external nonReentrant whenNotPaused {
        require(block.timestamp >= batchDeadline, "Too early");
        require(_currentBatch.length > 0, "Empty batch");

        uint256 currentBatchId = batchId;
        uint256 totalSwaps = _currentBatch.length;
        uint256 successCount = 0;

        for (uint256 i = 0; i < totalSwaps; ) {
            uint256 gasLeft = gasleft();
            uint256 remaining = totalSwaps - i;

            if (gasLeft < MIN_GAS_RESERVE * remaining) {
                break;
            }

            SwapRequest memory swap = _currentBatch[i];
            require(swap.user != address(0), "Invalid user");

            if (_userPendingAmount[swap.user] >= swap.amountIn) {
                _userPendingAmount[swap.user] -= swap.amountIn;
            }

            if (_executeSwap(swap)) {
                unchecked {
                    ++successCount;
                }
            }

            unchecked {
                ++i;
            }
        }

        emit BatchExecuted(
            currentBatchId,
            totalSwaps,
            successCount,
            block.timestamp
        );

        delete _currentBatch;
        unchecked {
            ++batchId;
        }
        batchDeadline = block.timestamp + batchDuration;
    }

    /// @dev Execute single swap
    function _executeSwap(SwapRequest memory swap) private returns (bool) {
        address[] memory path = new address[](2);
        path[0] = uniswapRouter.WETH();
        path[1] = swap.tokenOut;

        try
            uniswapRouter.swapExactETHForTokens{value: swap.amountIn}(
                swap.minAmountOut,
                path,
                swap.user,
                block.timestamp + SWAP_DEADLINE_BUFFER
            )
        returns (uint256[] memory amounts) {
            emit SwapCompleted(
                swap.user,
                swap.tokenOut,
                swap.amountIn,
                amounts[1]
            );
            return true;
        } catch {
            (bool sent, ) = swap.user.call{value: swap.amountIn}("");
            require(sent, "Refund failed");
            emit SwapFailed(swap.user, batchId, swap.amountIn);
            return false;
        }
    }

    /// @notice Emergency withdrawal
    function emergencyWithdraw() external nonReentrant {
        uint256 amount = _userPendingAmount[msg.sender];
        require(amount > 0, "No pending amount");

        _userPendingAmount[msg.sender] = 0;

        (bool success, ) = msg.sender.call{value: amount}("");
        require(success, "Withdraw failed");

        emit EmergencyWithdraw(msg.sender, amount, block.timestamp);
    }

    /// @notice Set batch duration
    /// @param newDuration New duration in seconds
    function setBatchDuration(uint256 newDuration) external onlyOwner {
        require(newDuration >= MIN_BATCH_DURATION, "Too short");
        require(newDuration <= MAX_BATCH_DURATION, "Too long");

        uint256 oldDuration = batchDuration;
        batchDuration = newDuration;

        emit BatchDurationUpdated(oldDuration, newDuration, msg.sender);
    }

    /// @notice Enable/disable allowlist
    /// @param enabled Allowlist status
    function setAllowlistEnabled(bool enabled) external onlyOwner {
        _allowlistEnabled = enabled;
        emit AllowlistStatusChanged(enabled, msg.sender);
    }

    /// @notice Update token allowlist
    /// @param token Token address
    /// @param allowed Allowed status
    function setTokenAllowlist(address token, bool allowed) external onlyOwner {
        require(token != address(0), "Invalid token");
        _allowedTokens[token] = allowed;
        emit TokenAllowlistUpdated(token, allowed, msg.sender);
    }

    /// @notice Get current batch
    function getCurrentBatch() external view returns (SwapRequest[] memory) {
        return _currentBatch;
    }

    /// @notice Get batch info
    function getBatchInfo()
        external
        view
        returns (
            uint256 _batchId,
            uint256 _swapCount,
            uint256 _deadline,
            uint256 _timeRemaining
        )
    {
        return (
            batchId,
            _currentBatch.length,
            batchDeadline,
            batchDeadline > block.timestamp ? batchDeadline - block.timestamp : 0
        );
    }

    /// @notice Get user pending amount
    function getUserPendingAmount(address user) external view returns (uint256) {
        return _userPendingAmount[user];
    }

    /// @notice Check if token allowed
    function isTokenAllowed(address token) external view returns (bool) {
        return !_allowlistEnabled || _allowedTokens[token];
    }

    /// @notice Check if allowlist enabled
    function isAllowlistEnabled() external view returns (bool) {
        return _allowlistEnabled;
    }

    receive() external payable {
        revert("Direct transfers not allowed");
    }

    fallback() external payable {
        revert("Fallback not allowed");
    }
}