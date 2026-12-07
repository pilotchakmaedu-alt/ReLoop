// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title ReLoopPassportRegistry
 * @notice Stores the latest "head hash" of each ReLoop Digital Product Passport ledger,
 *         giving the passport's history a permanent, independently checkable timestamp.
 *
 * STATUS: written for the ReLoop prototype. NOT compiled, tested or deployed by the
 * author of this file. Compile in Remix first, deploy to a TESTNET, and get a security
 * review before using it on a real network with real value.
 *
 * How it connects to the website (blockchain.html):
 *   - The ledger page shows each passport's "Head hash" (64 hex chars = bytes32) and
 *     "Blocks" (the block count).
 *   - anchor(passportId, 0x<head hash>, blocks) records them on-chain.
 *   - verify(passportId, 0x<head hash>) later returns true if that exact head hash was
 *     ever anchored for that passport, so anyone can check the history wasn't rewritten.
 */
contract ReLoopPassportRegistry {
    struct Anchor {
        bytes32 headHash;
        uint32 blockCount;
        uint64 timestamp;
        address anchoredBy;
    }

    address public owner;
    mapping(address => bool) public isAnchorer;

    // keccak256(passportId) => list of anchors, oldest first
    mapping(bytes32 => Anchor[]) private _history;
    // keccak256(passportKey, headHash) => was this head ever anchored?
    mapping(bytes32 => bool) private _knownHeads;

    event PassportAnchored(
        bytes32 indexed passportKey,
        string passportId,
        bytes32 headHash,
        uint32 blockCount,
        address indexed anchoredBy
    );
    event AnchorerSet(address indexed account, bool allowed);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    error NotOwner();
    error NotAnchorer();
    error InvalidPassportId();
    error InvalidHash();
    error MustAppend();
    error ZeroAddress();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlyAnchorer() {
        if (!isAnchorer[msg.sender]) revert NotAnchorer();
        _;
    }

    constructor() {
        owner = msg.sender;
        isAnchorer[msg.sender] = true;
        emit OwnershipTransferred(address(0), msg.sender);
        emit AnchorerSet(msg.sender, true);
    }

    /// @notice Allow or revoke an address (e.g. the ReLoop backend wallet) to anchor hashes.
    function setAnchorer(address account, bool allowed) external onlyOwner {
        if (account == address(0)) revert ZeroAddress();
        isAnchorer[account] = allowed;
        emit AnchorerSet(account, allowed);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddress();
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    /// @notice Record a passport ledger's head hash. blockCount must grow with every anchor,
    ///         so a passport's on-chain history is append-only.
    function anchor(string calldata passportId, bytes32 headHash, uint32 blockCount)
        external
        onlyAnchorer
    {
        uint256 len = bytes(passportId).length;
        if (len == 0 || len > 64) revert InvalidPassportId();
        if (headHash == bytes32(0)) revert InvalidHash();

        bytes32 key = keccak256(bytes(passportId));
        Anchor[] storage h = _history[key];
        if (blockCount == 0 || (h.length > 0 && blockCount <= h[h.length - 1].blockCount)) {
            revert MustAppend();
        }

        h.push(Anchor(headHash, blockCount, uint64(block.timestamp), msg.sender));
        _knownHeads[keccak256(abi.encodePacked(key, headHash))] = true;
        emit PassportAnchored(key, passportId, headHash, blockCount, msg.sender);
    }

    /// @notice True if this exact head hash was ever anchored for this passport.
    function verify(string calldata passportId, bytes32 headHash) external view returns (bool) {
        bytes32 key = keccak256(bytes(passportId));
        return _knownHeads[keccak256(abi.encodePacked(key, headHash))];
    }

    /// @notice The most recent anchor for a passport (all zeros if none yet).
    function latest(string calldata passportId)
        external
        view
        returns (bytes32 headHash, uint32 blockCount, uint64 timestamp, address anchoredBy)
    {
        Anchor[] storage h = _history[keccak256(bytes(passportId))];
        if (h.length == 0) return (bytes32(0), 0, 0, address(0));
        Anchor storage a = h[h.length - 1];
        return (a.headHash, a.blockCount, a.timestamp, a.anchoredBy);
    }

    function historyLength(string calldata passportId) external view returns (uint256) {
        return _history[keccak256(bytes(passportId))].length;
    }
}
