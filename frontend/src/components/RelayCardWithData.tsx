import { useEffect, useState } from "react";
import { RelayCard } from "./RelayCard";
import { useRelayNova } from "@/hooks/useRelayNova";
import { formatEther } from "viem";

interface RelayCardWithDataProps {
  relayId: string;
}

export const RelayCardWithData = ({ relayId }: RelayCardWithDataProps) => {
  const { getRelayDetails, getTeamNames } = useRelayNova();
  const [relayData, setRelayData] = useState<any>(null);

  const { data: details } = getRelayDetails(relayId);
  const { data: teamNames } = getTeamNames(relayId);

  useEffect(() => {
    if (details && teamNames) {
      const [organizer, entryFee, lockTime, prizePool, cancelled, settled, winningTeam] = details as any[];

      // Determine status
      let status: "active" | "ended" | "revealing" = "active";
      if (settled) {
        status = "ended";
      } else if (Date.now() >= Number(lockTime) * 1000) {
        status = "revealing";
      }

      setRelayData({
        id: relayId,
        name: relayId.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '),
        entryFee: formatEther(entryFee as bigint),
        prizePool: formatEther(prizePool as bigint),
        teams: teamNames as string[],
        deadline: new Date(Number(lockTime) * 1000).toLocaleDateString(),
        status,
        participants: 0,
      });
    }
  }, [details, teamNames, relayId]);

  if (!relayData) {
    return (
      <div className="p-6 bg-card/80 backdrop-blur-sm border border-border rounded-lg">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-muted rounded w-3/4"></div>
          <div className="h-4 bg-muted rounded w-1/2"></div>
          <div className="h-4 bg-muted rounded w-2/3"></div>
        </div>
      </div>
    );
  }

  return <RelayCard {...relayData} />;
};
