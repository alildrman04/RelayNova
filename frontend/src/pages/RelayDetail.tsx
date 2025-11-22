import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useRelayNova } from "@/hooks/useRelayNova";
import { useAccount } from "wagmi";
import { formatEther } from "viem";
import { motion } from "framer-motion";
import { ArrowLeft, Clock, Users, Coins, Trophy, Eye, Award } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { JoinRelayDialog } from "@/components/JoinRelayDialog";

interface RelayInfo {
  organizer: string;
  entryFee: bigint;
  lockTime: bigint;
  prizePool: bigint;
  cancelled: boolean;
  settled: boolean;
  winningTeam: number;
  publiclyDecryptable: boolean;
  teamCount: bigint;
}

interface TeamStats {
  revealedTimes: bigint[];
  memberCounts: bigint[];
}

const RelayDetail = () => {
  const { relayId } = useParams<{ relayId: string }>();
  const navigate = useNavigate();
  const { address } = useAccount();
  const { toast } = useToast();

  const [relayInfo, setRelayInfo] = useState<RelayInfo | null>(null);
  const [teamNames, setTeamNames] = useState<string[]>([]);
  const [teamStats, setTeamStats] = useState<TeamStats | null>(null);
  const [myParticipation, setMyParticipation] = useState<{ exists: boolean; teamIndex: number; claimed: boolean } | null>(null);

  const {
    getRelayDetails,
    getTeamNames,
    getTeamStats,
    getMyParticipation,
    requestReveal,
    settleRelay,
    claimPrize,
    isPending,
    isConfirming,
    isConfirmed
  } = useRelayNova();

  // Fetch relay details
  const { data: relayData } = getRelayDetails(relayId || "");
  const { data: teamNamesData } = getTeamNames(relayId || "");
  const { data: teamStatsData } = getTeamStats(relayId || "");
  const { data: participationData } = getMyParticipation(relayId || "", address);

  useEffect(() => {
    if (relayData) {
      const [organizer, entryFee, lockTime, prizePool, cancelled, settled, winningTeam, publiclyDecryptable, teamCount] = relayData as any[];
      setRelayInfo({
        organizer,
        entryFee,
        lockTime,
        prizePool,
        cancelled,
        settled,
        winningTeam,
        publiclyDecryptable,
        teamCount,
      });
    }
  }, [relayData]);

  useEffect(() => {
    if (teamNamesData) {
      setTeamNames(teamNamesData as string[]);
    }
  }, [teamNamesData]);

  useEffect(() => {
    if (teamStatsData) {
      const [revealedTimes, memberCounts] = teamStatsData as [bigint[], bigint[]];
      setTeamStats({ revealedTimes, memberCounts });
    }
  }, [teamStatsData]);

  useEffect(() => {
    if (participationData) {
      const [exists, teamIndex, claimed] = participationData as [boolean, number, boolean];
      setMyParticipation({ exists, teamIndex, claimed });
    }
  }, [participationData]);

  useEffect(() => {
    if (isConfirmed) {
      toast({
        title: "Transaction Successful",
        description: "Your action has been completed on-chain.",
      });
    }
  }, [isConfirmed, toast]);

  if (!relayId) {
    return <div>Invalid relay ID</div>;
  }

  if (!relayInfo) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="pt-32 container mx-auto px-4 text-center">
          <p className="text-muted-foreground">Loading relay details...</p>
        </div>
      </div>
    );
  }

  const isOrganizer = address && address.toLowerCase() === relayInfo.organizer.toLowerCase();
  const isActive = !relayInfo.cancelled && !relayInfo.settled && Date.now() < Number(relayInfo.lockTime) * 1000;
  const isLocked = Date.now() >= Number(relayInfo.lockTime) * 1000;
  const canReveal = isOrganizer && isLocked && !relayInfo.publiclyDecryptable && !relayInfo.cancelled;
  const canSettle = isOrganizer && relayInfo.publiclyDecryptable && !relayInfo.settled && !relayInfo.cancelled;

  const handleRequestReveal = () => {
    requestReveal(relayId);
  };

  const handleSettle = () => {
    settleRelay(relayId);
  };

  const handleClaimPrize = () => {
    claimPrize(relayId);
  };

  const getStatusBadge = () => {
    if (relayInfo.cancelled) {
      return <Badge className="bg-destructive text-destructive-foreground">CANCELLED</Badge>;
    }
    if (relayInfo.settled) {
      return <Badge className="bg-muted text-muted-foreground">ENDED</Badge>;
    }
    if (relayInfo.publiclyDecryptable) {
      return <Badge className="bg-accent text-accent-foreground">REVEALING</Badge>;
    }
    if (isActive) {
      return <Badge className="bg-primary text-primary-foreground">ACTIVE</Badge>;
    }
    return <Badge className="bg-warning text-warning-foreground">LOCKED</Badge>;
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="pt-32 pb-20 container mx-auto px-4">
        <Button
          variant="ghost"
          onClick={() => navigate("/")}
          className="mb-8"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Relays
        </Button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex justify-between items-start mb-8">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold mb-4">Relay Details</h1>
              <p className="text-muted-foreground">ID: {relayId}</p>
            </div>
            {getStatusBadge()}
          </div>

          {/* Relay Information */}
          <Card className="p-6 mb-8 bg-card/80 backdrop-blur-sm border-border">
            <h2 className="text-2xl font-bold mb-6">Relay Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="space-y-2">
                <div className="flex items-center text-muted-foreground">
                  <Coins className="h-4 w-4 mr-2 text-primary" />
                  <span className="text-sm">Entry Fee</span>
                </div>
                <p className="text-2xl font-bold">{formatEther(relayInfo.entryFee)} ETH</p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center text-muted-foreground">
                  <Trophy className="h-4 w-4 mr-2 text-accent" />
                  <span className="text-sm">Prize Pool</span>
                </div>
                <p className="text-2xl font-bold">{formatEther(relayInfo.prizePool)} ETH</p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center text-muted-foreground">
                  <Clock className="h-4 w-4 mr-2 text-primary" />
                  <span className="text-sm">Deadline</span>
                </div>
                <p className="text-lg font-semibold">
                  {new Date(Number(relayInfo.lockTime) * 1000).toLocaleString()}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center text-muted-foreground">
                  <Users className="h-4 w-4 mr-2 text-primary" />
                  <span className="text-sm">Teams</span>
                </div>
                <p className="text-2xl font-bold">{Number(relayInfo.teamCount)}</p>
              </div>
            </div>

            {isOrganizer && (
              <div className="mt-6 p-4 bg-primary/10 rounded-lg border border-primary/20">
                <p className="text-sm font-semibold text-primary">
                  <Award className="inline h-4 w-4 mr-2" />
                  You are the organizer of this relay
                </p>
              </div>
            )}
          </Card>

          {/* Teams Section */}
          <Card className="p-6 mb-8 bg-card/80 backdrop-blur-sm border-border">
            <h2 className="text-2xl font-bold mb-6">Teams & Performance</h2>
            <div className="space-y-4">
              {teamNames.map((team, idx) => (
                <div
                  key={idx}
                  className={`p-4 rounded-lg border ${
                    relayInfo.settled && relayInfo.winningTeam === idx
                      ? "border-primary bg-primary/10"
                      : "border-border bg-card/50"
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <h3 className="text-xl font-semibold">{team}</h3>
                      {relayInfo.settled && relayInfo.winningTeam === idx && (
                        <Badge className="bg-primary text-primary-foreground">
                          <Trophy className="h-3 w-3 mr-1" />
                          Winner
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">Members</p>
                        <p className="text-lg font-bold">
                          {teamStats ? Number(teamStats.memberCounts[idx]) : 0}
                        </p>
                      </div>
                      {relayInfo.publiclyDecryptable && teamStats && (
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">Total Time</p>
                          <p className="text-lg font-bold">
                            {Number(teamStats.revealedTimes[idx])}s
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Actions Section */}
          <Card className="p-6 bg-card/80 backdrop-blur-sm border-border">
            <h2 className="text-2xl font-bold mb-6">Actions</h2>
            <div className="flex flex-wrap gap-4">
              {isActive && !isOrganizer && (
                <JoinRelayDialog
                  relayId={relayId}
                  relayName={`Relay ${relayId}`}
                  teams={teamNames}
                  entryFee={formatEther(relayInfo.entryFee)}
                />
              )}

              {canReveal && (
                <Button
                  onClick={handleRequestReveal}
                  disabled={isPending || isConfirming}
                  className="bg-accent hover:bg-accent/90"
                >
                  <Eye className="mr-2 h-4 w-4" />
                  {isPending || isConfirming ? "Processing..." : "Request Reveal"}
                </Button>
              )}

              {canSettle && (
                <Button
                  onClick={handleSettle}
                  disabled={isPending || isConfirming}
                  className="bg-primary hover:bg-primary/90"
                >
                  <Trophy className="mr-2 h-4 w-4" />
                  {isPending || isConfirming ? "Processing..." : "Settle & Determine Winner"}
                </Button>
              )}

              {relayInfo.settled && myParticipation?.exists && !myParticipation.claimed && (
                <Button
                  onClick={handleClaimPrize}
                  disabled={isPending || isConfirming}
                  className="bg-primary hover:bg-primary/90"
                >
                  <Award className="mr-2 h-4 w-4" />
                  {isPending || isConfirming ? "Processing..." : "Claim Prize"}
                </Button>
              )}
            </div>

            {isLocked && !isOrganizer && (
              <p className="mt-4 text-sm text-muted-foreground">
                Registration is closed. Waiting for organizer to reveal results.
              </p>
            )}
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default RelayDetail;
