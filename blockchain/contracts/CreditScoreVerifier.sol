// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title CreditScoreVerifier
 * @notice Stores SHA-256 hashes of credit score predictions on-chain,
 *         providing an immutable audit trail.
 */
contract CreditScoreVerifier {

    // ── Data structure ───────────────────────────────────────────
    struct PredictionRecord {
        string  predictionHash;   // SHA-256 of (input features + score + risk)
        uint256 score;            // Credit score 300–900
        string  riskCategory;     // "Low" | "Medium" | "High"
        uint256 timestamp;        // Block timestamp
        address submitter;        // Wallet that stored the record
        bool    exists;
    }

    // ── State ────────────────────────────────────────────────────
    address public owner;
    uint256 public totalPredictions;

    mapping(string => PredictionRecord) private predictions;
    string[] private predictionHashes;          // ordered index

    // ── Events ───────────────────────────────────────────────────
    event PredictionStored(
        string  indexed predictionHash,
        uint256         score,
        string          riskCategory,
        address         submitter,
        uint256         timestamp
    );

    event OwnershipTransferred(address indexed previous, address indexed newOwner);

    // ── Modifiers ────────────────────────────────────────────────
    modifier onlyOwner() {
        require(msg.sender == owner, "CreditScoreVerifier: caller is not owner");
        _;
    }

    modifier hashNotEmpty(string memory _hash) {
        require(bytes(_hash).length > 0, "CreditScoreVerifier: hash cannot be empty");
        _;
    }

    modifier notAlreadyStored(string memory _hash) {
        require(!predictions[_hash].exists, "CreditScoreVerifier: hash already stored");
        _;
    }

    // ── Constructor ──────────────────────────────────────────────
    constructor() {
        owner = msg.sender;
        emit OwnershipTransferred(address(0), msg.sender);
    }

    // ── Write ────────────────────────────────────────────────────
    /**
     * @notice Store a new credit prediction hash on-chain.
     * @param _predictionHash  SHA-256 hex string of the prediction payload
     * @param _score           Credit score (300–900)
     * @param _riskCategory    Risk level string
     */
    function storePrediction(
        string memory _predictionHash,
        uint256       _score,
        string memory _riskCategory
    )
        external
        hashNotEmpty(_predictionHash)
        notAlreadyStored(_predictionHash)
    {
        require(_score >= 300 && _score <= 900, "CreditScoreVerifier: score out of range");

        predictions[_predictionHash] = PredictionRecord({
            predictionHash : _predictionHash,
            score          : _score,
            riskCategory   : _riskCategory,
            timestamp      : block.timestamp,
            submitter      : msg.sender,
            exists         : true
        });

        predictionHashes.push(_predictionHash);
        totalPredictions++;

        emit PredictionStored(_predictionHash, _score, _riskCategory, msg.sender, block.timestamp);
    }

    // ── Read ─────────────────────────────────────────────────────
    /**
     * @notice Retrieve a stored prediction record by its hash.
     */
    function getPrediction(string memory _predictionHash)
        external
        view
        hashNotEmpty(_predictionHash)
        returns (
            string  memory predictionHash,
            uint256        score,
            string  memory riskCategory,
            uint256        timestamp,
            address        submitter
        )
    {
        require(predictions[_predictionHash].exists, "CreditScoreVerifier: record not found");
        PredictionRecord storage rec = predictions[_predictionHash];
        return (rec.predictionHash, rec.score, rec.riskCategory, rec.timestamp, rec.submitter);
    }

    /**
     * @notice Check whether a hash has been stored.
     */
    function predictionExists(string memory _predictionHash)
        external
        view
        returns (bool)
    {
        return predictions[_predictionHash].exists;
    }

    /**
     * @notice Return hashes for a paginated slice of stored records.
     */
    function getPredictionHashes(uint256 offset, uint256 limit)
        external
        view
        returns (string[] memory)
    {
        uint256 total = predictionHashes.length;
        if (offset >= total) return new string[](0);
        uint256 end = offset + limit > total ? total : offset + limit;
        string[] memory result = new string[](end - offset);
        for (uint256 i = offset; i < end; i++) {
            result[i - offset] = predictionHashes[i];
        }
        return result;
    }

    // ── Admin ────────────────────────────────────────────────────
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "CreditScoreVerifier: zero address");
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }
}
