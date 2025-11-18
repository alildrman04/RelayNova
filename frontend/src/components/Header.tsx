import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Zap } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";

export const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const isHomePage = location.pathname === "/";

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div
            className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
            onClick={() => navigate("/")}
          >
            <Zap className="h-8 w-8 text-primary" />
            <span className="text-2xl font-bold">Relay Nova</span>
          </div>

          <nav className="hidden md:flex items-center gap-8">
            {isHomePage ? (
              <>
                <a href="#relays" className="text-foreground hover:text-primary transition-colors">
                  Relays
                </a>
                <a href="#how-it-works" className="text-foreground hover:text-primary transition-colors">
                  How It Works
                </a>
                <a href="#faq" className="text-foreground hover:text-primary transition-colors">
                  FAQ
                </a>
              </>
            ) : (
              <button
                onClick={() => navigate("/")}
                className="text-foreground hover:text-primary transition-colors"
              >
                Home
              </button>
            )}
            <button
              onClick={() => navigate("/my-relays")}
              className={`font-medium transition-colors ${
                location.pathname === "/my-relays"
                  ? "text-primary"
                  : "text-foreground hover:text-primary"
              }`}
            >
              My Relays
            </button>
          </nav>

          <ConnectButton />
        </div>
      </div>
    </header>
  );
};
