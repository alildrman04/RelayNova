import { useState, useEffect } from "react";
import { Plus, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useRelayNova } from "@/hooks/useRelayNova";

export const CreateRelayDialog = () => {
  const [teams, setTeams] = useState<string[]>([]);
  const [teamInput, setTeamInput] = useState("");
  const [relayName, setRelayName] = useState("");
  const [entryFee, setEntryFee] = useState("");
  const [deadline, setDeadline] = useState("");
  const [open, setOpen] = useState(false);

  const { toast } = useToast();
  const { createRelay, isPending, isConfirming, isConfirmed, error, hash, refetchRelayIds } = useRelayNova();

  // Monitor transaction success
  useEffect(() => {
    if (isConfirmed && hash) {
      toast({
        title: "✅ Relay Created!",
        description: (
          <div className="flex flex-col gap-2">
            <p>Your relay challenge has been created on-chain.</p>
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
      setOpen(false);
      setTeams([]);
      setRelayName("");
      setEntryFee("");
      setDeadline("");
      refetchRelayIds();
    }
  }, [isConfirmed, hash, toast, refetchRelayIds]);

  // Monitor transaction submission
  useEffect(() => {
    if (hash && isPending) {
      toast({
        title: "🔄 Transaction Submitted",
        description: (
          <div className="flex flex-col gap-2">
            <p className="text-sm">Creating your relay...</p>
            <a
              href={`https://sepolia.etherscan.io/tx/${hash}`}
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:underline text-sm font-medium"
            >
              View on Etherscan →
            </a>
          </div>
        ) as any,
      });
    }
  }, [hash, isPending, toast]);

  // Monitor transaction errors
  useEffect(() => {
    if (error && !isPending && !isConfirming) {
      const errorMessage = error.message || "Transaction failed";
      toast({
        title: "❌ Transaction Failed",
        description: (
          <div className="flex flex-col gap-2">
            <p className="text-sm">{errorMessage}</p>
            {hash && (
              <a
                href={`https://sepolia.etherscan.io/tx/${hash}`}
                target="_blank"
                rel="noreferrer"
                className="text-primary hover:underline text-sm font-medium"
              >
                View on Etherscan →
              </a>
            )}
          </div>
        ) as any,
        variant: "destructive",
      });
    }
  }, [error, isPending, isConfirming, hash, toast]);

  const addTeam = () => {
    if (teamInput.trim() && !teams.includes(teamInput.trim())) {
      setTeams([...teams, teamInput.trim()]);
      setTeamInput("");
    }
  };

  const removeTeam = (teamToRemove: string) => {
    setTeams(teams.filter((team) => team !== teamToRemove));
  };

  const handleCreate = () => {
    if (!relayName || !entryFee || !deadline || teams.length < 2) {
      toast({
        title: "Missing Information",
        description: "Please fill in all fields and add at least 2 teams.",
        variant: "destructive",
      });
      return;
    }

    const deadlineDate = new Date(deadline);
    const currentDate = new Date();
    const durationSeconds = Math.floor((deadlineDate.getTime() - currentDate.getTime()) / 1000);

    if (durationSeconds < 900) {
      toast({
        title: "Invalid Duration",
        description: "Duration must be at least 15 minutes.",
        variant: "destructive",
      });
      return;
    }

    const relayId = `relay-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    createRelay(relayId, teams, entryFee, durationSeconds);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground glow-border">
          <Plus className="mr-2 h-5 w-5" />
          Create New Relay
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-2xl">Create Relay Challenge</DialogTitle>
          <DialogDescription>
            Set up an encrypted team relay race. All scores remain private until you reveal them.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div>
            <Label htmlFor="name">Relay Name</Label>
            <Input
              id="name"
              value={relayName}
              onChange={(e) => setRelayName(e.target.value)}
              placeholder="Summer Sprint Challenge"
              className="mt-2 bg-background border-border"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="entryFee">Entry Fee (ETH)</Label>
              <Input
                id="entryFee"
                type="number"
                step="0.001"
                value={entryFee}
                onChange={(e) => setEntryFee(e.target.value)}
                placeholder="0.01"
                className="mt-2 bg-background border-border"
              />
            </div>

            <div>
              <Label htmlFor="deadline">Registration Deadline</Label>
              <Input
                id="deadline"
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="mt-2 bg-background border-border"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="teams">Team Names</Label>
            <div className="flex gap-2 mt-2">
              <Input
                id="teams"
                value={teamInput}
                onChange={(e) => setTeamInput(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && addTeam()}
                placeholder="Enter team name"
                className="bg-background border-border"
              />
              <Button type="button" onClick={addTeam} variant="secondary">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            
            {teams.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {teams.map((team) => (
                  <Badge key={team} variant="secondary" className="text-sm py-1 px-3">
                    {team}
                    <button
                      onClick={() => removeTeam(team)}
                      className="ml-2 hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-2">
              Add at least 2 teams. Press Enter or click + to add.
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          <Button
            onClick={handleCreate}
            disabled={teams.length < 2 || isPending || isConfirming}
            className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground glow-border"
          >
            {isPending || isConfirming ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {isPending ? "Confirm in wallet..." : "Creating..."}
              </>
            ) : (
              "Create Relay"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
