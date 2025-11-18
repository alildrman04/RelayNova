import { Hero } from "@/components/Hero";
import { RelayCardWithData } from "@/components/RelayCardWithData";
import { CreateRelayDialog } from "@/components/CreateRelayDialog";
import { Header } from "@/components/Header";
import { motion } from "framer-motion";
import { useRelayNova } from "@/hooks/useRelayNova";

const Index = () => {
  const { relayIds } = useRelayNova();

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="pt-20">
        <Hero />

        {/* Active Relays Section */}
        <section id="relays" className="py-20 bg-gradient-to-b from-background to-card/30">
          <div className="container mx-auto px-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <h2 className="text-4xl md:text-5xl font-bold mb-4">Active Relays</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto mb-8">
                Join an ongoing challenge or create your own encrypted relay race
              </p>
              <CreateRelayDialog />
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-12">
              {relayIds && relayIds.length > 0 ? (
                relayIds.map((relayId, idx) => (
                  <motion.div
                    key={relayId as string}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: idx * 0.1 }}
                    viewport={{ once: true }}
                  >
                    <RelayCardWithData relayId={relayId as string} />
                  </motion.div>
                ))
              ) : (
                <div className="col-span-full text-center py-12 text-muted-foreground">
                  <p className="text-lg mb-4">
                    {relayIds === undefined ? "Loading..." : "No active relays yet. Be the first to create one!"}
                  </p>
                  {relayIds !== undefined && relayIds.length === 0 && (
                    <p className="text-sm text-muted-foreground/70">
                      Connect your wallet to Sepolia network to view and create relays
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="py-20 bg-card/20">
          <div className="container mx-auto px-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className="text-center mb-16"
            >
              <h2 className="text-4xl md:text-5xl font-bold mb-4">How It Works</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Fully encrypted relay races powered by fhEVM technology
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                {
                  step: "01",
                  title: "Create or Join",
                  description: "Organizers create relays with team slots and entry fees. Participants pay to join their chosen team.",
                },
                {
                  step: "02",
                  title: "Submit Encrypted Scores",
                  description: "Each participant uploads their performance as encrypted data (euint64) via fhEVM SDK.",
                },
                {
                  step: "03",
                  title: "On-Chain Privacy",
                  description: "All scores accumulate as encrypted values. No one can see actual times until reveal.",
                },
                {
                  step: "04",
                  title: "Reveal & Payout",
                  description: "Organizer triggers reveal. Gateway decrypts totals. Winners automatically split the prize pool.",
                },
              ].map((item, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: idx * 0.1 }}
                  viewport={{ once: true }}
                  className="relative p-6 bg-card border border-border rounded-lg"
                >
                  <div className="text-6xl font-bold text-primary/20 mb-4">{item.step}</div>
                  <h3 className="text-xl font-semibold mb-3">{item.title}</h3>
                  <p className="text-muted-foreground text-sm">{item.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="py-20">
          <div className="container mx-auto px-4 max-w-3xl">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className="text-center mb-16"
            >
              <h2 className="text-4xl md:text-5xl font-bold mb-4">FAQ</h2>
              <p className="text-muted-foreground text-lg">
                Common questions about Relay Nova
              </p>
            </motion.div>

            <div className="space-y-6">
              {[
                {
                  q: "What is FHE and why does it matter?",
                  a: "Fully Homomorphic Encryption (FHE) allows computation on encrypted data. Your scores stay private until the organizer reveals them - no one can cheat by seeing others' times.",
                },
                {
                  q: "How are winners determined?",
                  a: "The team with the shortest total encrypted time wins. All encrypted scores are summed on-chain without revealing individual performances until the final reveal.",
                },
                {
                  q: "What happens if there's a tie?",
                  a: "In case of a tie, all tied teams split the prize pool equally. The smart contract handles this automatically.",
                },
                {
                  q: "Can I get a refund?",
                  a: "Yes! If the relay is cancelled before completion or if registration deadline passes without enough participants, all entry fees are automatically refunded.",
                },
              ].map((faq, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: idx * 0.1 }}
                  viewport={{ once: true }}
                  className="p-6 bg-card border border-border rounded-lg"
                >
                  <h3 className="text-lg font-semibold mb-2">{faq.q}</h3>
                  <p className="text-muted-foreground">{faq.a}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="py-12 border-t border-border">
          <div className="container mx-auto px-4 text-center">
            <p className="text-muted-foreground">
              © 2025 Relay Nova. Powered by fhEVM. Built on transparency and encryption.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default Index;
