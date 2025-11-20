import { useState, useEffect } from "react";
import { Loader2, Clock } from "lucide-react";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useAccount } from "wagmi";
import { encryptUint64 } from "@/lib/fhe";
import { RELAY_NOVA_ADDRESS } from "@/constants/contracts";

interface JoinRelayDialogProps {
  relayId: string;
  relayName: string;
  teams: string[];
  entryFee: string;
}

export const JoinRelayDialog = ({ relayId, relayName, teams, entryFee }: JoinRelayDialogProps) => {
  const [selectedTeam, setSelectedTeam] = useState<string>("");
  const [timeValue, setTimeValue] = useState<string>("");
  const [open, setOpen] = useState(false);
  const [isEncrypting, setIsEncrypting] = useState(false);

  const { toast } = useToast();
  const { joinRelay, isPending, isConfirming, isConfirmed, error, hash } = useRelayNova();
  const { address } = useAccount();

  // Monitor transaction success
  useEffect(() => {
    if (isConfirmed && hash) {
      toast({
        title: "✅ Successfully Joined!",
        description: (
          <div className="flex flex-col gap-2">
            <p>You've joined {relayName} on team {selectedTeam}</p>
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
      setSelectedTeam("");
      setTimeValue("");
    }
  }, [isConfirmed, hash, toast, relayName, selectedTeam]);

  // Monitor transaction submission
  useEffect(() => {
    if (hash && isPending) {
      toast({
        title: "🔄 Transaction Submitted",
        description: (
          <div className="flex flex-col gap-2">
            <p className="text-sm">Waiting for confirmation...</p>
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

  const handleJoin = async () => {
    if (!selectedTeam || !timeValue) {
      toast({
        title: "Missing Information",
        description: "Please select a team and enter your time.",
        variant: "destructive",
      });
      return;
    }

    const teamIndex = teams.indexOf(selectedTeam);
    if (teamIndex === -1) {
      toast({
        title: "Invalid Team",
        description: "Please select a valid team.",
        variant: "destructive",
      });
      return;
    }

    const timeInSeconds = parseFloat(timeValue);
    if (isNaN(timeInSeconds) || timeInSeconds <= 0) {
      toast({
        title: "Invalid Time",
        description: "Please enter a valid time in seconds.",
        variant: "destructive",
      });
      return;
    }

    if (!address) {
      toast({
        title: "Wallet Not Connected",
        description: "Please connect your wallet first.",
        variant: "destructive",
      });
      return;
    }

    if (!window.ethereum) {
      toast({
        title: "No Wallet Provider",
        description: "Please install MetaMask or another Web3 wallet.",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsEncrypting(true);

      // Convert time to integer (milliseconds for more precision)
      const timeInMs = Math.floor(timeInSeconds * 1000);

      // Encrypt the time using FHE
      toast({
        title: "Encrypting...",
        description: "Generating FHE proof for your time. This may take a moment.",
      });

      const { data: encryptedTime, proof } = await encryptUint64(
        timeInMs,
        RELAY_NOVA_ADDRESS,
        address,
        window.ethereum
      );

      setIsEncrypting(false);

      // Call contract with encrypted data
      joinRelay(relayId, teamIndex, encryptedTime, proof, entryFee);

    } catch (error) {
      setIsEncrypting(false);
      console.error("Encryption or join error:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to join relay. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground glow-border">
          Join Relay
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-2xl">Join {relayName}</DialogTitle>
          <DialogDescription>
            Select your team and submit your encrypted performance time. Entry fee: {entryFee} ETH
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div>
            <Label>Select Team</Label>
            <RadioGroup value={selectedTeam} onValueChange={setSelectedTeam} className="mt-3">
              {teams.map((team) => (
                <div key={team} className="flex items-center space-x-3 p-3 rounded-lg border border-border hover:border-primary/50 transition-colors">
                  <RadioGroupItem value={team} id={team} />
                  <Label htmlFor={team} className="flex-1 cursor-pointer font-medium">
                    {team}
                  </Label>
                  <Badge variant="secondary">Available</Badge>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div>
            <Label htmlFor="time">Your Time (seconds)</Label>
            <div className="mt-2 relative">
              <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="time"
                type="number"
                step="0.01"
                value={timeValue}
                onChange={(e) => setTimeValue(e.target.value)}
                placeholder="e.g., 45.32"
                className="pl-10 bg-background border-border"
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Your time will be encrypted using FHE and stored on-chain privately.
            </p>
          </div>

          <div className="bg-muted/50 p-4 rounded-lg">
            <h4 className="font-semibold text-sm mb-2">How It Works</h4>
            <ul className="text-xs text-muted-foreground space-y-1">
              <li>• Your time is encrypted using Fully Homomorphic Encryption (FHE)</li>
              <li>• No one can see your actual time until the organizer reveals results</li>
              <li>• Team times are summed while encrypted on-chain</li>
              <li>• Entry fee goes to the prize pool for the winning team</li>
            </ul>
          </div>
        </div>

        <div className="flex gap-3">
          <Button
            onClick={handleJoin}
            disabled={!selectedTeam || !timeValue || isEncrypting || isPending || isConfirming}
            className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground glow-border"
          >
            {isEncrypting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Encrypting...
              </>
            ) : isPending || isConfirming ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {isPending ? "Confirm in wallet..." : "Joining..."}
              </>
            ) : (
              `Join for ${entryFee} ETH`
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
