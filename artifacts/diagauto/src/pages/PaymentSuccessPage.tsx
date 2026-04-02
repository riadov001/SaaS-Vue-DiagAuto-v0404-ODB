import { Link, useSearch } from "wouter";
import { CheckCircle, Wrench } from "lucide-react";

export default function PaymentSuccessPage() {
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
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-3">
            Paiement confirme !
          </h1>
          <p className="text-muted-foreground mb-2">
            Votre rendez-vous de diagnostic a bien ete enregistre.
          </p>
          <p className="text-muted-foreground mb-6">
            Vous allez recevoir un email de confirmation avec tous les details.
          </p>
          {appointmentId && (
            <p className="text-sm text-muted-foreground mb-6">
              Reference :{" "}
              <span className="font-mono font-semibold text-foreground">
                {appointmentId.slice(0, 8).toUpperCase()}
              </span>
            </p>
          )}
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/mes-rendez-vous"
              className="bg-primary text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-primary/90 transition-colors"
            >
              Voir mes rendez-vous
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
