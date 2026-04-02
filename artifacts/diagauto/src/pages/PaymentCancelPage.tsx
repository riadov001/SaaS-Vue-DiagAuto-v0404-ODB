import { Link, useSearch } from "wouter";
import { XCircle, Wrench } from "lucide-react";

export default function PaymentCancelPage() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const appointmentId = params.get("appointment");

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex flex-col">
      <header className="border-b border-border bg-white">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Wrench className="w-4 h-4 text-white" />
            </div>
            <span className="text-xl font-bold text-foreground">DiagAuto</span>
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
