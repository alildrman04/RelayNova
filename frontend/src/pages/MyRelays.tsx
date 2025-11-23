import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { useAccount } from "wagmi";
import { useRelayNova } from "@/hooks/useRelayNova";
import { formatEther } from "viem";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Trophy, Clock, Users, Gift, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

interface RelayParticipation {
  relayId: string;
  relayName: string;
  teamIndex: number;
  teamName: string;
  claimed: boolean;
  status: "active" | "ended" | "revealing";
  entryFee: string;
  prizePool: string;
  winningTeam: number | null;
  isWinner: boolean;
  lockTime: Date;
}

export default function MyRelays() {
  const { address } = useAccount();
  const { toast } = useToast();
  const { relayIds, claimPrize, isPending, isConfirming, isConfirmed, error, hash } = useRelayNova();
  const [participations, setParticipations] = useState<RelayParticipation[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadTrigger, setReloadTrigger] = useState(0);

  // Monitor claim success
  useEffect(() => {
    if (isConfirmed && hash) {
      toast({
        title: "✅ Prize Claimed!",
        description: (
          <div className="flex flex-col gap-2">
            <p>Your prize has been transferred to your wallet.</p>
            <a
              href={`https://sepolia.etherscan.io/tx/${hash}`}
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:underline text-sm font-medium"
            >
              View transaction on Etherscan →
            </a>
          </div>
        ) as any,
      });
      // Trigger reload
      setReloadTrigger(prev => prev + 1);
    }
  }, [isConfirmed, hash, toast]);

  // Monitor claim errors
  useEffect(() => {
    if (error && !isPending && !isConfirming) {
      toast({
        title: "❌ Claim Failed",
        description: error.message || "Failed to claim prize",
        variant: "destructive",
      });
    }
  }, [error, isPending, isConfirming, toast]);

  useEffect(() => {
    const loadParticipations = async () => {
      if (!address || !relayIds || relayIds.length === 0) {
        setLoading(false);
        return;
      }

      setLoading(true);
      const userParticipations: RelayParticipation[] = [];

      // Use Promise.all to fetch all data in parallel
      try {
        const results = await Promise.all(
          (relayIds as string[]).map(async (relayId) => {
            try {
              // Fetch data using direct contract calls instead of hooks
              const contract = {
                address: '0x86e7b131717E106dD0600aA2414eA3f3EF06eCa3' as const,
                abi: [
                  {
                    name: 'getMyParticipation',
                    type: 'function',
                    stateMutability: 'view',
                    inputs: [
                      { name: 'relayId', type: 'string' },
                      { name: 'user', type: 'address' }
                    ],
                    outputs: [
                      { name: 'exists', type: 'bool' },
                      { name: 'teamIndex', type: 'uint8' },
                      { name: 'claimed', type: 'bool' }
                    ]
                  },
                  {
                    name: 'getReplicaRelay',
                    type: 'function',
                    stateMutability: 'view',
                    inputs: [{ name: 'relayId', type: 'string' }],
                    outputs: [
                      { name: 'organizer', type: 'address' },
                      { name: 'entryFee', type: 'uint256' },
                      { name: 'lockTime', type: 'uint256' },
                      { name: 'prizePool', type: 'uint256' },
                      { name: 'cancelled', type: 'bool' },
                      { name: 'settled', type: 'bool' },
                      { name: 'winningTeam', type: 'uint8' },
                      { name: 'publiclyDecryptable', type: 'bool' },
                      { name: 'teamCount', type: 'uint256' }
                    ]
                  },
                  {
                    name: 'getReplicaTeamNames',
                    type: 'function',
                    stateMutability: 'view',
                    inputs: [{ name: 'relayId', type: 'string' }],
                    outputs: [{ name: '', type: 'string[]' }]
                  }
                ] as const
              };

              // Use wagmi's readContract
              const { readContract } = await import('wagmi/actions');
              const { config } = await import('@/lib/wagmi');

              const [participation, details, teamNames] = await Promise.all([
                readContract(config, {
                  ...contract,
                  functionName: 'getMyParticipation',
                  args: [relayId, address]
                }),
                readContract(config, {
                  ...contract,
                  functionName: 'getReplicaRelay',
                  args: [relayId]
                }),
                readContract(config, {
                  ...contract,
                  functionName: 'getReplicaTeamNames',
                  args: [relayId]
                })
              ]);

              if (!participation[0]) return null; // User didn't participate

              const [organizer, entryFee, lockTime, prizePool, cancelled, settled, winningTeam] = details;
              const teamIndex = participation[1];
              const claimed = participation[2];

              let status: "active" | "ended" | "revealing" = "active";
              if (settled) {
                status = "ended";
              } else if (Date.now() >= Number(lockTime) * 1000) {
                status = "revealing";
              }

              const isWinner = settled && winningTeam !== 255 && teamIndex === winningTeam;

              return {
                relayId,
                relayName: relayId.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '),
                teamIndex,
                teamName: teamNames[teamIndex],
                claimed,
                status,
                entryFee: formatEther(entryFee),
                prizePool: formatEther(prizePool),
                winningTeam: settled && winningTeam !== 255 ? winningTeam : null,
                isWinner,
                lockTime: new Date(Number(lockTime) * 1000),
              };
            } catch (err) {
              console.error(`Error loading participation for ${relayId}:`, err);
              return null;
            }
          })
        );

        // Filter out null results
        const validParticipations = results.filter((p): p is RelayParticipation => p !== null);
        setParticipations(validParticipations);
      } catch (error) {
        console.error('Error loading participations:', error);
      }

      setLoading(false);
    };

    loadParticipations();
  }, [address, relayIds, reloadTrigger]);

  const handleClaim = (relayId: string) => {
    claimPrize(relayId);
  };

  if (!address) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="pt-32 pb-20">
          <div className="container mx-auto px-4">
            <div className="max-w-2xl mx-auto text-center">
              <h1 className="text-4xl font-bold mb-4">My Relays</h1>
              <p className="text-muted-foreground mb-8">
                Please connect your wallet to view your relay participations.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="pt-32 pb-20">
          <div className="container mx-auto px-4">
            <div className="max-w-6xl mx-auto">
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="pt-32 pb-20">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-12"
            >
              <h1 className="text-4xl md:text-5xl font-bold mb-4">My Relays</h1>
              <p className="text-muted-foreground text-lg">
                Track your relay participations and claim your prizes
              </p>
            </motion.div>

            {participations.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="text-center py-20"
              >
                <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h2 className="text-2xl font-semibold mb-2">No Relays Yet</h2>
                <p className="text-muted-foreground mb-6">
                  You haven't joined any relays yet. Join a relay to get started!
                </p>
                <Button onClick={() => window.location.href = "/"}>
                  Browse Relays
                </Button>
              </motion.div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {participations.map((participation, idx) => (
                  <motion.div
                    key={participation.relayId}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: idx * 0.1 }}
                  >
                    <Card className="border-border bg-card/80 backdrop-blur-sm hover:border-primary/50 transition-all">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="text-2xl mb-2">{participation.relayName}</CardTitle>
                            <CardDescription className="flex items-center gap-2">
                              <Badge variant="secondary">{participation.teamName}</Badge>
                              <Badge variant={
                                participation.status === "active" ? "default" :
                                participation.status === "revealing" ? "outline" :
                                "secondary"
                              }>
                                {participation.status}
                              </Badge>
                            </CardDescription>
                          </div>
                          {participation.isWinner && (
                            <Trophy className="h-8 w-8 text-yellow-500" />
                          )}
                        </div>
                      </CardHeader>

                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                          <div className="flex items-center gap-2">
                            <Gift className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <p className="text-xs text-muted-foreground">Prize Pool</p>
                              <p className="font-semibold">{participation.prizePool} ETH</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <p className="text-xs text-muted-foreground">Deadline</p>
                              <p className="font-semibold">{participation.lockTime.toLocaleDateString()}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <ExternalLink className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <p className="text-xs text-muted-foreground">Entry Fee</p>
                              <p className="font-semibold">{participation.entryFee} ETH</p>
                            </div>
                          </div>
                        </div>

                        {participation.status === "ended" && (
                          <div className="border-t border-border pt-4">
                            {participation.isWinner && !participation.claimed ? (
                              <div className="flex items-center justify-between bg-primary/10 p-4 rounded-lg">
                                <div>
                                  <p className="font-semibold text-primary mb-1">🎉 You Won!</p>
                                  <p className="text-sm text-muted-foreground">
                                    Claim your share of the prize pool
                                  </p>
                                </div>
                                <Button
                                  onClick={() => handleClaim(participation.relayId)}
                                  disabled={isPending || isConfirming}
                                  className="bg-primary hover:bg-primary/90"
                                >
                                  {isPending || isConfirming ? (
                                    <>
                                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                      {isPending ? "Confirm..." : "Claiming..."}
                                    </>
                                  ) : (
                                    <>
                                      <Gift className="mr-2 h-4 w-4" />
                                      Claim Prize
                                    </>
                                  )}
                                </Button>
                              </div>
                            ) : participation.isWinner && participation.claimed ? (
                              <div className="bg-green-500/10 p-4 rounded-lg">
                                <p className="font-semibold text-green-500">✅ Prize Claimed</p>
                                <p className="text-sm text-muted-foreground mt-1">
                                  You have successfully claimed your prize
                                </p>
                              </div>
                            ) : participation.winningTeam !== null ? (
                              <div className="bg-muted/50 p-4 rounded-lg">
                                <p className="font-semibold">Relay Ended</p>
                                <p className="text-sm text-muted-foreground mt-1">
                                  Better luck next time!
                                </p>
                              </div>
                            ) : (
                              <div className="bg-muted/50 p-4 rounded-lg">
                                <p className="font-semibold">Tie - Refund Available</p>
                                <p className="text-sm text-muted-foreground mt-1">
                                  This relay ended in a tie. You can claim a refund.
                                </p>
                              </div>
                            )}
                          </div>
                        )}

                        {participation.status === "revealing" && (
                          <div className="border-t border-border pt-4">
                            <div className="bg-yellow-500/10 p-4 rounded-lg">
                              <p className="font-semibold text-yellow-500">⏳ Revealing Results</p>
                              <p className="text-sm text-muted-foreground mt-1">
                                The organizer is revealing the results. Check back soon!
                              </p>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
