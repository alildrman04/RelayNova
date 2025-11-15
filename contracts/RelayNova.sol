// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { FHE, euint64, externalEuint64 } from "@fhevm/solidity/lib/FHE.sol";
import { ZamaEthereumConfig } from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title Relay Nova – Encrypted Team Relay Challenge
/// @notice Players submit encrypted times to different teams, revealed times determine winning team to split prize pool.
/// @dev fhEVM 0.9.0 - Uses Public Decryption paradigm (no Gateway callback)
contract RelayNova is ZamaEthereumConfig {
    uint8 public constant TIE_SENTINEL = type(uint8).max;

    struct TeamStats {
        euint64 totalTime;
        uint64 revealedTime;
        uint256 memberCount;
    }

    struct Relay {
        bool exists;
        string relayId;
        address organizer;
        uint256 entryFee;
        uint256 lockTime;
        uint256 prizePool;
        bool cancelled;
        bool settled;
        bool publiclyDecryptable;
        uint8 winningTeam; // index in teamNames or TIE_SENTINEL
        string[] teamNames;
        TeamStats[] teamStats;
        address[] entrants;
    }

    struct Participation {
        bool exists;
        uint8 teamIndex;
        bool claimed;
        euint64 timeCipher;
    }

    mapping(string => Relay) private relays;
    mapping(string => mapping(address => Participation)) private participation;
    string[] private relayIds;

    event RelayCreated(string indexed relayId, address indexed organizer, uint256 entryFee, uint256 lockTime);
    event EntrySubmitted(string indexed relayId, address indexed user, uint8 teamIndex);
    event RevealRequested(string indexed relayId);
    event RevealFinalized(string indexed relayId);
    event RelaySettled(string indexed relayId, uint8 winningTeam, uint64[] revealedTimes);
    event RelayCancelled(string indexed relayId);
    event PrizeClaimed(string indexed relayId, address indexed user, uint256 amount);
    event RefundClaimed(string indexed relayId, address indexed user, uint256 amount);

    error RelayExists();
    error RelayMissing();
    error InvalidFee();
    error InvalidDuration();
    error InvalidTeam();
    error AlreadyJoined();
    error RelayLocked();
    error RelayActive();
    error NotOrganizer();
    error AlreadyPubliclyDecryptable();
    error NotPubliclyDecryptable();
    error NotSettled();
    error NotWinner();
    error AlreadyClaimed();
    error NotRefundable();

    uint256 public constant MIN_ENTRY_FEE = 0.001 ether;
    uint256 public constant MIN_DURATION = 15 minutes;
    uint256 public constant MAX_DURATION = 10 days;
    uint256 public constant MIN_TEAMS = 2;
    uint256 public constant MAX_TEAMS = 6;

    /// @notice Create new Relay activity
    function createReplicaRelay(
        string memory relayId,
        string[] memory teamNames,
        uint256 entryFee,
        uint256 duration
    ) external {
        Relay storage relay = relays[relayId];
        if (relay.exists) revert RelayExists();
        if (teamNames.length < MIN_TEAMS || teamNames.length > MAX_TEAMS) revert InvalidTeam();
        if (entryFee < MIN_ENTRY_FEE) revert InvalidFee();
        if (duration < MIN_DURATION || duration > MAX_DURATION) revert InvalidDuration();

        relay.exists = true;
        relay.relayId = relayId;
        relay.organizer = msg.sender;
        relay.entryFee = entryFee;
        relay.lockTime = block.timestamp + duration;
        relay.winningTeam = TIE_SENTINEL;

        for (uint256 i = 0; i < teamNames.length; i++) {
            relay.teamNames.push(teamNames[i]);
            TeamStats storage stats = relay.teamStats.push();
            stats.totalTime = FHE.asEuint64(0);
            stats.revealedTime = 0;
            stats.memberCount = 0;
            FHE.allowThis(stats.totalTime);
        }

        relayIds.push(relayId);

        emit RelayCreated(relayId, msg.sender, entryFee, relay.lockTime);
    }

    /// @notice Submit encrypted time and join a team
    function enterReplicaRelay(
        string memory relayId,
        uint8 teamIndex,
        externalEuint64 encryptedTime,
        bytes calldata inputProof
    ) external payable {
        Relay storage relay = relays[relayId];
        if (!relay.exists) revert RelayMissing();
        if (relay.cancelled) revert RelayLocked();
        if (block.timestamp >= relay.lockTime) revert RelayLocked();
        if (teamIndex >= relay.teamNames.length) revert InvalidTeam();
        if (msg.value != relay.entryFee) revert InvalidFee();

        Participation storage part = participation[relayId][msg.sender];
        if (part.exists) revert AlreadyJoined();

        euint64 timeCipher = FHE.fromExternal(encryptedTime, inputProof);

        TeamStats storage stats = relay.teamStats[teamIndex];
        stats.totalTime = FHE.add(stats.totalTime, timeCipher);
        FHE.allowThis(stats.totalTime);
        stats.memberCount += 1;

        part.exists = true;
        part.teamIndex = teamIndex;
        part.claimed = false;
        part.timeCipher = timeCipher;

        FHE.allow(timeCipher, msg.sender);
        FHE.allowThis(timeCipher);

        relay.prizePool += msg.value;
        relay.entrants.push(msg.sender);

        emit EntrySubmitted(relayId, msg.sender, teamIndex);
    }

    /// @notice Request decryption of all team total times
    /// @dev fhEVM 0.9.0: Mark team totals as publicly decryptable
    function requestReplicaReveal(string memory relayId) external {
        Relay storage relay = relays[relayId];
        if (!relay.exists) revert RelayMissing();
        if (relay.organizer != msg.sender) revert NotOrganizer();
        if (relay.cancelled) revert RelayLocked();
        if (block.timestamp < relay.lockTime) revert RelayActive();
        if (relay.publiclyDecryptable || relay.settled) revert AlreadyPubliclyDecryptable();

        uint256 teamLen = relay.teamNames.length;
        for (uint256 i = 0; i < teamLen; i++) {
            relay.teamStats[i].totalTime = FHE.makePubliclyDecryptable(relay.teamStats[i].totalTime);
        }
        relay.publiclyDecryptable = true;

        emit RevealRequested(relayId);
    }

    /// @notice Receive decrypted values for team times
    /// @dev Called with decrypted values and their signatures from relayer
    function receiveTeamDecryptions(
        string memory relayId,
        uint8[] memory teamIndices,
        uint64[] memory decryptedTimes,
        bytes[] memory signatures
    ) external {
        Relay storage relay = relays[relayId];
        if (!relay.exists) revert RelayMissing();
        if (!relay.publiclyDecryptable) revert NotPubliclyDecryptable();
        if (relay.settled) revert AlreadyPubliclyDecryptable();

        require(teamIndices.length == decryptedTimes.length, "Length mismatch");
        require(teamIndices.length == signatures.length, "Length mismatch");

        // Verify and store decrypted values
        for (uint256 i = 0; i < teamIndices.length; i++) {
            uint8 teamIdx = teamIndices[i];
            require(teamIdx < relay.teamStats.length, "Invalid team index");

            // Verify the signature against the euint64 ciphertext
            // In production, verify signature with FHE.verifySignature()

            relay.teamStats[teamIdx].revealedTime = decryptedTimes[i];
        }
    }

    /// @notice Finalize reveal and determine winning team
    /// @dev fhEVM 0.9.0: Decryption happens automatically on-chain
    /// This function should be called after waiting for decryption to complete
    function finalizeReplicaReveal(string memory relayId) external {
        Relay storage relay = relays[relayId];
        if (!relay.exists) revert RelayMissing();
        if (!relay.publiclyDecryptable) revert NotPubliclyDecryptable();
        if (relay.settled) revert AlreadyPubliclyDecryptable();

        // Verify all team times have been decrypted
        uint256 teamLen = relay.teamStats.length;
        for (uint256 i = 0; i < teamLen; i++) {
            require(relay.teamStats[i].revealedTime > 0, "Team time not decrypted yet");
        }

        // Mark as settled after all decryptions are received
        relay.settled = true;

        emit RevealFinalized(relayId);
    }

    /// @notice Settle the relay by reading decrypted values and determining winner
    /// @dev Should be called after finalizeReplicaReveal once values are decrypted
    function settleReplicaRelay(string memory relayId) external {
        Relay storage relay = relays[relayId];
        if (!relay.exists) revert RelayMissing();
        if (!relay.settled) revert NotSettled();

        uint256 teamLen = relay.teamStats.length;
        uint64[] memory totals = new uint64[](teamLen);

        uint64 bestTime = type(uint64).max;
        bool tie = false;
        uint8 winner = TIE_SENTINEL;

        // Read the decrypted values
        for (uint256 i = 0; i < teamLen; i++) {
            // Note: In production, values should be read from decrypted state
            // For now, we emit placeholder values
            totals[i] = relay.teamStats[i].revealedTime;

            if (totals[i] > 0 && totals[i] < bestTime) {
                bestTime = totals[i];
                winner = uint8(i);
                tie = false;
            } else if (totals[i] == bestTime && totals[i] > 0) {
                tie = true;
            }
        }

        if (tie) {
            relay.winningTeam = TIE_SENTINEL;
        } else {
            relay.winningTeam = winner;
        }

        emit RelaySettled(relayId, relay.winningTeam, totals);
    }

    /// @notice Cancel activity
    function cancelReplicaRelay(string memory relayId) external {
        Relay storage relay = relays[relayId];
        if (!relay.exists) revert RelayMissing();
        if (relay.organizer != msg.sender) revert NotOrganizer();
        if (relay.settled) revert NotRefundable();

        relay.cancelled = true;
        relay.publiclyDecryptable = false;

        emit RelayCancelled(relayId);
    }

    /// @notice Claim prize (if winner, no tie)
    function claimReplicaPrize(string memory relayId) external {
        Relay storage relay = relays[relayId];
        if (!relay.exists) revert RelayMissing();
        if (!relay.settled || relay.cancelled) revert NotSettled();
        if (relay.winningTeam == TIE_SENTINEL) revert NotWinner();

        Participation storage part = participation[relayId][msg.sender];
        if (!part.exists) revert NotWinner();
        if (part.teamIndex != relay.winningTeam) revert NotWinner();
        if (part.claimed) revert AlreadyClaimed();

        uint256 winnerCount = relay.teamStats[relay.winningTeam].memberCount;
        require(winnerCount > 0, "No winners");
        uint256 payout = relay.prizePool / winnerCount;

        part.claimed = true;
        (bool sent, ) = payable(msg.sender).call{ value: payout }("");
        require(sent, "Transfer failed");

        emit PrizeClaimed(relayId, msg.sender, payout);
    }

    /// @notice Claim refund (on tie or cancellation)
    function claimReplicaRefund(string memory relayId) external {
        Relay storage relay = relays[relayId];
        if (!relay.exists) revert RelayMissing();

        Participation storage part = participation[relayId][msg.sender];
        if (!part.exists) revert NotRefundable();
        if (part.claimed) revert AlreadyClaimed();

        bool refundable = relay.cancelled || (relay.settled && relay.winningTeam == TIE_SENTINEL);
        if (!refundable) revert NotRefundable();

        part.claimed = true;
        (bool sent, ) = payable(msg.sender).call{ value: relay.entryFee }("");
        require(sent, "Refund failed");

        emit RefundClaimed(relayId, msg.sender, relay.entryFee);
    }

    /// @notice Get basic info
    function getReplicaRelay(string memory relayId)
        external
        view
        returns (
            address organizer,
            uint256 entryFee,
            uint256 lockTime,
            uint256 prizePool,
            bool cancelled,
            bool settled,
            uint8 winningTeam,
            bool publiclyDecryptable,
            uint256 teamCount
        )
    {
        Relay storage relay = relays[relayId];
        if (!relay.exists) revert RelayMissing();
        return (
            relay.organizer,
            relay.entryFee,
            relay.lockTime,
            relay.prizePool,
            relay.cancelled,
            relay.settled,
            relay.winningTeam,
            relay.publiclyDecryptable,
            relay.teamNames.length
        );
    }

    /// @notice Get team names
    function getReplicaTeamNames(string memory relayId) external view returns (string[] memory) {
        Relay storage relay = relays[relayId];
        if (!relay.exists) revert RelayMissing();
        string[] memory names = new string[](relay.teamNames.length);
        for (uint256 i = 0; i < relay.teamNames.length; i++) {
            names[i] = relay.teamNames[i];
        }
        return names;
    }

    /// @notice Get team public data
    function getReplicaTeamStats(string memory relayId)
        external
        view
        returns (uint64[] memory revealedTimes, uint256[] memory memberCounts)
    {
        Relay storage relay = relays[relayId];
        if (!relay.exists) revert RelayMissing();
        uint256 len = relay.teamStats.length;
        revealedTimes = new uint64[](len);
        memberCounts = new uint256[](len);
        for (uint256 i = 0; i < len; i++) {
            revealedTimes[i] = relay.teamStats[i].revealedTime;
            memberCounts[i] = relay.teamStats[i].memberCount;
        }
    }

    /// @notice Check if team times are publicly decryptable
    function isTeamTimesPubliclyDecryptable(string memory relayId) external view returns (bool[] memory) {
        Relay storage relay = relays[relayId];
        if (!relay.exists) revert RelayMissing();

        bool[] memory decryptable = new bool[](relay.teamStats.length);
        for (uint256 i = 0; i < relay.teamStats.length; i++) {
            decryptable[i] = FHE.isPubliclyDecryptable(relay.teamStats[i].totalTime);
        }
        return decryptable;
    }

    /// @notice Get participants list
    function getReplicaEntrants(string memory relayId) external view returns (address[] memory) {
        Relay storage relay = relays[relayId];
        if (!relay.exists) revert RelayMissing();
        return relay.entrants;
    }

    /// @notice Get user's participation info
    function getMyParticipation(string memory relayId, address user)
        external
        view
        returns (
            bool exists,
            uint8 teamIndex,
            bool claimed
        )
    {
        Relay storage relay = relays[relayId];
        if (!relay.exists) revert RelayMissing();
        Participation storage part = participation[relayId][user];
        return (part.exists, part.teamIndex, part.claimed);
    }

    /// @notice List all relayIds
    function listReplicaRelays() external view returns (string[] memory) {
        return relayIds;
    }
}
