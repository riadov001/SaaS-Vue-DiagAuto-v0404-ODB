import { Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { LogoLight } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CheckCircle, MapPin, Shield, Zap, ArrowRight, Menu, X } from "lucide-react";
import { useState } from "react";

export default function HomePage() {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const dashboardHref = user
    ? user.role === "technician"
      ? "/ma-tournee"
      : user.role === "customer"
        ? "/mes-rendez-vous"
        : "/tableau-de-bord"
    : null;

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#CE1126]/8 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-[#F5A623]/6 rounded-full blur-[100px]" />
      </div>

      <header className="glass sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/">
            <LogoLight />
          </Link>

          <nav className="hidden md:flex items-center gap-2">
            {dashboardHref ? (
              <Link
                href={dashboardHref}
                className="text-sm font-medium text-muted-foreground hover:text-foreground px-3 py-2 rounded-lg transition-colors"
              >
                Mon espace
              </Link>
            ) : (
              <>
                <Link
                  href="/connexion"
                  className="text-sm font-medium text-muted-foreground hover:text-foreground px-3 py-2 rounded-lg transition-colors"
                >
                  Connexion
                </Link>
                <Link
                  href="/inscription"
                  className="text-sm font-medium text-muted-foreground hover:text-foreground px-3 py-2 rounded-lg transition-colors"
                >
                  Inscription
                </Link>
              </>
            )}
            <ThemeToggle />
            <Link
              href="/reserver"
              className="btn-gradient text-sm px-5 py-2.5 rounded-xl ml-1"
            >
              Analyser mon vehicule
            </Link>
          </nav>

          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-muted-foreground hover:text-foreground"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden glass border-t border-border/50 px-4 pb-4 space-y-2">
            {dashboardHref ? (
              <Link
                href={dashboardHref}
                onClick={() => setMobileMenuOpen(false)}
                className="block text-sm font-medium text-foreground py-2.5"
              >
                Mon espace
              </Link>
            ) : (
              <>
                <Link
                  href="/connexion"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-sm font-medium text-foreground py-2.5"
                >
                  Connexion
                </Link>
                <Link
                  href="/inscription"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-sm font-medium text-foreground py-2.5"
                >
                  Inscription
                </Link>
              </>
            )}
            <Link
              href="/reserver"
              onClick={() => setMobileMenuOpen(false)}
              className="block btn-gradient text-sm px-5 py-3 rounded-xl text-center"
            >
              Analyser mon vehicule
            </Link>
          </div>
        )}
      </header>

      <section className="relative py-20 md:py-32 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 glass text-sm font-medium px-4 py-2 rounded-full mb-8">
            <Zap className="w-3.5 h-3.5 text-[#F5A623]" />
            <span className="text-gradient font-semibold">Diagnostics IA</span>
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black leading-tight mb-6 tracking-tight">
            Diagnostics automobiles
            <br />
            <span className="text-gradient">nouvelle generation</span>
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            Analysez votre vehicule en quelques secondes grace a notre
            moteur d'intelligence artificielle. Nos techniciens certifies
            se deplacent a votre domicile avec un equipement OBD professionnel.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/reserver"
              className="btn-gradient text-base font-bold px-8 py-4 rounded-2xl inline-flex items-center justify-center gap-2"
            >
              Analyser mon vehicule
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#comment-ca-marche"
              className="glass text-foreground text-base font-semibold px-8 py-4 rounded-2xl hover:bg-white/10 transition-all text-center"
            >
              Comment ca marche
            </a>
          </div>
          <p className="text-sm text-muted-foreground mt-6">
            A partir de 29 € TTC · Deplacement inclus jusqu'a 20 km
          </p>
        </div>
      </section>

      <section className="relative py-20 px-4" id="comment-ca-marche">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Comment ca <span className="text-gradient">marche</span>
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Un service simple, rapide et transparent en 3 etapes
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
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
                className="glass rounded-2xl p-6 group hover:glow-red transition-all duration-300"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#CE1126]/20 to-[#F5A623]/20 flex items-center justify-center mb-5">
                  <Icon className="w-5 h-5 text-[#CE1126]" />
                </div>
                <div className="absolute top-4 right-6 text-5xl font-black text-foreground/5">
                  {step}
                </div>
                <h3 className="font-bold text-lg mb-2">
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

      <section className="relative py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Tarifs <span className="text-gradient">transparents</span></h2>
          <p className="text-muted-foreground mb-12">
            Pas de surprise, le prix est calcule avant votre paiement
          </p>
          <div className="glass rounded-3xl p-8 md:p-10 max-w-sm mx-auto glow-gold">
            <div className="text-5xl font-black text-gradient mb-1">29 €</div>
            <div className="text-muted-foreground text-sm mb-6">Forfait de base</div>
            <ul className="text-sm text-left space-y-3 mb-6">
              {[
                "Deplacement inclus jusqu'a 20 km",
                "Diagnostic OBD complet",
                "Analyse IA en francais",
                "Rapport detaille",
                "Facture electronique",
              ].map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full bg-gradient-to-br from-[#CE1126] to-[#F5A623] flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="w-3 h-3 text-white" />
                  </div>
                  <span className="text-foreground/80">{item}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">
              + 0,50 € / km au-dela de 20 km
            </p>
          </div>
        </div>
      </section>

      <section className="relative py-20 px-4">
        <div className="max-w-3xl mx-auto">
          <div className="rounded-3xl p-8 md:p-12 text-center bg-gradient-to-br from-[#CE1126] to-[#F5A623] relative overflow-hidden">
            <div className="absolute inset-0 opacity-10">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white rounded-full blur-[80px]" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white rounded-full blur-[60px]" />
            </div>
            <div className="relative">
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
                Pret a diagnostiquer votre vehicule ?
              </h2>
              <p className="text-white/80 mb-8 text-lg">
                Prenez rendez-vous en moins de 2 minutes
              </p>
              <Link
                href="/reserver"
                className="bg-white text-[#CE1126] text-base font-bold px-8 py-4 rounded-2xl hover:bg-white/90 transition-all inline-flex items-center gap-2 shadow-lg"
              >
                Analyser mon vehicule
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="relative py-8 px-4 border-t border-border/50">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <LogoLight size="sm" />
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} DiagAuto. Tous droits reserves.
          </p>
          <div className="flex gap-6">
            <Link href="/connexion" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Connexion
            </Link>
            <Link href="/inscription" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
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
