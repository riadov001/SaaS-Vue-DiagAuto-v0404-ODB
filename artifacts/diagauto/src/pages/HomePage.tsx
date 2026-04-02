import { Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { CheckCircle, MapPin, Clock, Shield, Star, Wrench } from "lucide-react";

export default function HomePage() {
  const { user } = useAuth();

  const dashboardHref = user
    ? user.role === "technician"
      ? "/ma-tournee"
      : user.role === "customer"
        ? "/mes-rendez-vous"
        : "/tableau-de-bord"
    : null;

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b border-border bg-white sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Wrench className="w-4 h-4 text-white" />
            </div>
            <span className="text-xl font-bold text-foreground tracking-tight">
              DiagAuto
            </span>
          </div>
          <nav className="flex items-center gap-3">
            {dashboardHref ? (
              <Link
                href={dashboardHref}
                className="text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                Mon espace
              </Link>
            ) : (
              <>
                <Link
                  href="/connexion"
                  className="text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  Connexion
                </Link>
                <Link
                  href="/inscription"
                  className="text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  Créer un compte
                </Link>
              </>
            )}
            <Link
              href="/reserver"
              className="bg-primary text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
            >
              Prendre rendez-vous
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-b from-slate-50 to-white py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-sm font-medium px-4 py-1.5 rounded-full mb-6">
            <Shield className="w-3.5 h-3.5" />
            Diagnostic OBD professionnel
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-foreground leading-tight mb-6">
            Le diagnostic automobile
            <br />
            <span className="text-primary">directement chez vous</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
            Nos techniciens certifiés se déplacent à votre domicile avec un
            équipement OBD professionnel pour diagnostiquer votre véhicule. Résultats
            instantanés, analyse IA et rapport complet.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/reserver"
              className="bg-primary text-white text-base font-semibold px-8 py-3.5 rounded-xl hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
            >
              Prendre rendez-vous
            </Link>
            <a
              href="#comment-ca-marche"
              className="border border-border text-foreground text-base font-semibold px-8 py-3.5 rounded-xl hover:bg-muted transition-colors"
            >
              Comment ca marche
            </a>
          </div>
          <p className="text-sm text-muted-foreground mt-4">
            A partir de 29 € TTC · Deplacement inclus jusqu'a 20 km
          </p>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 px-4 bg-white" id="comment-ca-marche">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">
              Comment ca marche
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Un service simple, rapide et transparent en 3 etapes
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: "1",
                title: "Prenez rendez-vous",
                desc: "Renseignez les informations de votre vehicule et choisissez un creneau. Paiement securise en ligne.",
                icon: Calendar,
              },
              {
                step: "2",
                title: "Notre technicien se deplace",
                desc: "Un technicien certifie arrive chez vous avec le materiel OBD professionnel pour effectuer le diagnostic.",
                icon: MapPin,
              },
              {
                step: "3",
                title: "Recevez votre rapport",
                desc: "Analyse complete avec codes erreurs, diagnostic IA en francais et recommandations de reparation.",
                icon: CheckCircle,
              },
            ].map(({ step, title, desc, icon: Icon }) => (
              <div
                key={step}
                className="relative bg-card border border-border rounded-2xl p-6"
              >
                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-primary" />
                </div>
                <div className="absolute top-4 right-4 text-4xl font-bold text-muted/30">
                  {step}
                </div>
                <h3 className="font-semibold text-lg text-foreground mb-2">
                  {title}
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-16 px-4 bg-slate-50">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-foreground mb-4">Tarifs transparents</h2>
          <p className="text-muted-foreground mb-10">
            Pas de surprise, le prix est calcule avant votre paiement
          </p>
          <div className="bg-white border border-border rounded-2xl p-8 max-w-sm mx-auto shadow-sm">
            <div className="text-4xl font-bold text-foreground mb-1">29 €</div>
            <div className="text-muted-foreground text-sm mb-4">Forfait de base</div>
            <ul className="text-sm text-left space-y-2 mb-6">
              {[
                "Deplacement inclus jusqu'a 20 km",
                "Diagnostic OBD complet",
                "Analyse IA en francais",
                "Rapport detaille",
                "Facture electronique",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-primary flex-shrink-0" />
                  <span className="text-muted-foreground">{item}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">
              + 0,50 € / km au-dela de 20 km
            </p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4 bg-primary">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Pret a diagnostiquer votre vehicule ?
          </h2>
          <p className="text-white/80 mb-8">
            Prenez rendez-vous en moins de 2 minutes
          </p>
          <Link
            href="/reserver"
            className="bg-white text-primary text-base font-semibold px-8 py-3.5 rounded-xl hover:bg-white/90 transition-colors inline-block"
          >
            Prendre rendez-vous maintenant
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 border-t border-border bg-white">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-primary rounded flex items-center justify-center">
              <Wrench className="w-3 h-3 text-white" />
            </div>
            <span className="font-bold text-foreground">DiagAuto</span>
          </div>
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} DiagAuto. Tous droits reserves.
          </p>
          <div className="flex gap-6">
            <Link href="/connexion" className="text-sm text-muted-foreground hover:text-foreground">
              Connexion
            </Link>
            <Link href="/inscription" className="text-sm text-muted-foreground hover:text-foreground">
              Inscription
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Calendar({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/>
      <line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  );
}
