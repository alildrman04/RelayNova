import { motion } from "framer-motion";
import { Clock, Users, Coins, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { JoinRelayDialog } from "@/components/JoinRelayDialog";
import { useNavigate } from "react-router-dom";

interface RelayCardProps {
  id: string;
  name: string;
  entryFee: string;
  prizePool: string;
  teams: string[];
  deadline: string;
  status: "active" | "ended" | "revealing";
  participants: number;
}

export const RelayCard = ({
  id,
  name,
  entryFee,
  prizePool,
  teams,
  deadline,
  status,
  participants,
}: RelayCardProps) => {
  const navigate = useNavigate();

  const statusColors = {
    active: "bg-primary text-primary-foreground",
    ended: "bg-muted text-muted-foreground",
    revealing: "bg-accent text-accent-foreground",
  };

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="p-6 bg-card/80 backdrop-blur-sm border-border hover:border-primary/50 transition-all">
        <div className="flex justify-between items-start mb-4">
          <h3 className="text-2xl font-bold">{name}</h3>
          <Badge className={statusColors[status]}>
            {status.toUpperCase()}
          </Badge>
        </div>

        <div className="space-y-3 mb-6">
          <div className="flex items-center text-muted-foreground">
            <Coins className="h-4 w-4 mr-2 text-primary" />
            <span className="text-sm">Entry Fee: <span className="text-foreground font-semibold">{entryFee} ETH</span></span>
          </div>

          <div className="flex items-center text-muted-foreground">
            <Coins className="h-4 w-4 mr-2 text-accent" />
            <span className="text-sm">Prize Pool: <span className="text-foreground font-semibold">{prizePool} ETH</span></span>
          </div>

          <div className="flex items-center text-muted-foreground">
            <Users className="h-4 w-4 mr-2 text-primary" />
            <span className="text-sm">Participants: <span className="text-foreground font-semibold">{participants}</span></span>
          </div>

          <div className="flex items-center text-muted-foreground">
            <Calendar className="h-4 w-4 mr-2 text-primary" />
            <span className="text-sm">Deadline: <span className="text-foreground font-semibold">{deadline}</span></span>
          </div>
        </div>

        <div className="mb-4">
          <p className="text-sm text-muted-foreground mb-2">Teams:</p>
          <div className="flex flex-wrap gap-2">
            {teams.map((team, idx) => (
              <Badge key={idx} variant="secondary" className="text-xs">
                {team}
              </Badge>
            ))}
          </div>
        </div>

        {status === "active" && (
          <JoinRelayDialog
            relayId={id}
            relayName={name}
            teams={teams}
            entryFee={entryFee}
          />
        )}

        {status === "revealing" && (
          <Button
            className="w-full"
            variant="secondary"
            onClick={() => navigate(`/relay/${id}`)}
          >
            <Clock className="mr-2 h-4 w-4 animate-pulse" />
            Revealing Results...
          </Button>
        )}

        {status === "ended" && (
          <Button
            className="w-full"
            variant="outline"
            onClick={() => navigate(`/relay/${id}`)}
          >
            View Results
          </Button>
        )}
      </Card>
    </motion.div>
  );
};
