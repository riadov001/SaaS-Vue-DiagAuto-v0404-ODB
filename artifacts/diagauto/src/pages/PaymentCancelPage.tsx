import { Link, useSearch } from "wouter";
import { LogoLight } from "@/components/Logo";
import { XCircle } from "lucide-react";

export default function PaymentCancelPage() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const appointmentId = params.get("appointment");

  return (
    <div className="min-h-screen bg-gradient-to-b from-card to-background flex flex-col">
      <header className="border-b border-border bg-card">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center">
          <Link href="/">
            <LogoLight />
          </Link>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <XCircle className="w-10 h-10 text-red-500" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-3">
            Paiement annule
          </h1>
          <p className="text-muted-foreground mb-6">
            Votre paiement a ete annule. Votre rendez-vous n'a pas ete confirme.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/reserver"
              className="bg-primary text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-primary/90 transition-colors"
            >
              Reessayer
            </Link>
            <Link
              href="/"
              className="border border-border text-foreground font-semibold px-6 py-2.5 rounded-lg hover:bg-muted transition-colors"
            >
              Retour a l'accueil
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
