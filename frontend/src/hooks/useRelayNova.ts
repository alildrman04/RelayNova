import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { RELAY_NOVA_ADDRESS, RELAY_NOVA_ABI } from '@/constants/contracts';
import { parseEther } from 'viem';

export function useRelayNova() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  });

  // Read all relay IDs
  const { data: relayIds, refetch: refetchRelayIds } = useReadContract({
    address: RELAY_NOVA_ADDRESS,
    abi: RELAY_NOVA_ABI,
    functionName: 'listReplicaRelays',
  });

  // Function to get relay details
  const getRelayDetails = (relayId: string) => {
    return useReadContract({
      address: RELAY_NOVA_ADDRESS,
      abi: RELAY_NOVA_ABI,
      functionName: 'getReplicaRelay',
      args: [relayId],
    });
  };

  // Function to get team names
  const getTeamNames = (relayId: string) => {
    return useReadContract({
      address: RELAY_NOVA_ADDRESS,
      abi: RELAY_NOVA_ABI,
      functionName: 'getReplicaTeamNames',
      args: [relayId],
    });
  };

  // Function to get team stats
  const getTeamStats = (relayId: string) => {
    return useReadContract({
      address: RELAY_NOVA_ADDRESS,
      abi: RELAY_NOVA_ABI,
      functionName: 'getReplicaTeamStats',
      args: [relayId],
    });
  };

  // Function to get my participation
  const getMyParticipation = (relayId: string, userAddress: `0x${string}` | undefined) => {
    return useReadContract({
      address: RELAY_NOVA_ADDRESS,
      abi: RELAY_NOVA_ABI,
      functionName: 'getMyParticipation',
      args: [relayId, userAddress || '0x0000000000000000000000000000000000000000'],
    });
  };

  // Function to create a relay
  const createRelay = (
    relayId: string,
    teamNames: string[],
    entryFee: string,
    duration: number
  ) => {
    writeContract({
      address: RELAY_NOVA_ADDRESS,
      abi: RELAY_NOVA_ABI,
      functionName: 'createReplicaRelay',
      args: [relayId, teamNames, parseEther(entryFee), BigInt(duration)],
    });
  };

  // Function to join a relay
  const joinRelay = (
    relayId: string,
    teamIndex: number,
    encryptedTime: `0x${string}`,
    proof: `0x${string}`,
    entryFee: string
  ) => {
    writeContract({
      address: RELAY_NOVA_ADDRESS,
      abi: RELAY_NOVA_ABI,
      functionName: 'enterReplicaRelay',
      args: [relayId, teamIndex, encryptedTime, proof],
      value: parseEther(entryFee),
    });
  };

  // Function to request reveal
  const requestReveal = (relayId: string) => {
    writeContract({
      address: RELAY_NOVA_ADDRESS,
      abi: RELAY_NOVA_ABI,
      functionName: 'requestReplicaReveal',
      args: [relayId],
    });
  };

  // Function to settle relay
  const settleRelay = (relayId: string) => {
    writeContract({
      address: RELAY_NOVA_ADDRESS,
      abi: RELAY_NOVA_ABI,
      functionName: 'settleReplicaRelay',
      args: [relayId],
    });
  };

  // Function to claim prize
  const claimPrize = (relayId: string) => {
    writeContract({
      address: RELAY_NOVA_ADDRESS,
      abi: RELAY_NOVA_ABI,
      functionName: 'claimReplicaPrize',
      args: [relayId],
    });
  };

  return {
    relayIds,
    refetchRelayIds,
    getRelayDetails,
    getTeamNames,
    getTeamStats,
    getMyParticipation,
    createRelay,
    joinRelay,
    requestReveal,
    settleRelay,
    claimPrize,
    isPending,
    isConfirming,
    isConfirmed,
    error,
    hash,
  };
}
