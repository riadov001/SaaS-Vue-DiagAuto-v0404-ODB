import { Link, useSearch } from "wouter";
import { LogoLight } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { XCircle } from "lucide-react";

export default function PaymentCancelPage() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const appointmentId = params.get("appointment");

  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/3 right-1/3 w-72 h-72 bg-[#CE1126]/8 rounded-full blur-[100px]" />
      </div>

      <header className="glass border-b border-border/50 relative z-10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/">
            <LogoLight />
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center px-4 relative z-10">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-red-400/20 to-red-600/20 flex items-center justify-center mx-auto mb-6">
            <XCircle className="w-10 h-10 text-red-500" />
          </div>
          <h1 className="text-2xl font-bold mb-3">
            Paiement annule
          </h1>
          <p className="text-muted-foreground mb-6">
            Votre paiement a ete annule. Votre rendez-vous n'a pas ete confirme.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/reserver"
              className="btn-gradient px-6 py-3 rounded-xl"
            >
              Reessayer
            </Link>
            <Link
              href="/"
              className="glass font-semibold px-6 py-3 rounded-xl hover:bg-white/10 transition-all"
            >
              Retour a l'accueil
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
