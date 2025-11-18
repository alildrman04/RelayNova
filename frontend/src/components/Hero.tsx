import { motion } from "framer-motion";
import { Shield, Zap, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import heroImage from "@/assets/hero-bg.jpg";

export const Hero = () => {
  return (
    <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
      {/* Background Image with Overlay */}
      <div 
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${heroImage})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-background/95 via-background/80 to-background"></div>
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center max-w-4xl mx-auto"
        >
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5 }}
            className="mb-6"
          >
            <span className="inline-block px-4 py-2 bg-primary/10 border border-primary/30 rounded-full text-primary text-sm font-semibold animate-pulse-glow">
              Powered by Fully Homomorphic Encryption
            </span>
          </motion.div>

          <h1 className="text-5xl md:text-7xl font-bold mb-6 glow-text">
            Relay Nova
          </h1>
          
          <p className="text-xl md:text-2xl text-muted-foreground mb-12 max-w-2xl mx-auto">
            Compete in encrypted team relay challenges where your scores remain private until the final reveal. 
            Fair, transparent, and secured by blockchain.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
            <Button size="lg" className="text-lg px-8 bg-primary hover:bg-primary/90 text-primary-foreground glow-border">
              <Zap className="mr-2 h-5 w-5" />
              Create Relay
            </Button>
            <Button size="lg" variant="secondary" className="text-lg px-8">
              View Active Relays
            </Button>
          </div>

          {/* Features */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.8 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-20"
          >
            <div className="flex flex-col items-center p-6 bg-card/50 backdrop-blur-sm border border-border rounded-lg">
              <Shield className="h-12 w-12 text-primary mb-4" />
              <h3 className="text-xl font-semibold mb-2">Encrypted Scores</h3>
              <p className="text-muted-foreground text-sm">
                All performance data is encrypted on-chain using fhEVM until the reveal
              </p>
            </div>

            <div className="flex flex-col items-center p-6 bg-card/50 backdrop-blur-sm border border-border rounded-lg">
              <Trophy className="h-12 w-12 text-accent mb-4" />
              <h3 className="text-xl font-semibold mb-2">Fair Competition</h3>
              <p className="text-muted-foreground text-sm">
                No one can see team standings until the organizer reveals results
              </p>
            </div>

            <div className="flex flex-col items-center p-6 bg-card/50 backdrop-blur-sm border border-border rounded-lg">
              <Zap className="h-12 w-12 text-primary mb-4" />
              <h3 className="text-xl font-semibold mb-2">Instant Payouts</h3>
              <p className="text-muted-foreground text-sm">
                Winners automatically split the prize pool via smart contracts
              </p>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Animated Grid Background */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="absolute inset-0" style={{
          backgroundImage: `
            linear-gradient(to right, hsl(var(--primary)) 1px, transparent 1px),
            linear-gradient(to bottom, hsl(var(--primary)) 1px, transparent 1px)
          `,
          backgroundSize: '50px 50px'
        }}></div>
      </div>
    </section>
  );
};
