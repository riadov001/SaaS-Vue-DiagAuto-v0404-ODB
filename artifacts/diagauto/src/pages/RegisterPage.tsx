import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { LogoLight } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function RegisterPage() {
  const { register } = useAuth();
  const [, navigate] = useLocation();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    passwordConfirm: "",
  });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.passwordConfirm) {
      setError("Les mots de passe ne correspondent pas");
      return;
    }
    if (form.password.length < 6) {
      setError("Le mot de passe doit faire au moins 6 caracteres");
      return;
    }
    setIsLoading(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        phone: form.phone || undefined,
        password: form.password,
      });
      navigate("/mes-rendez-vous");
    } catch (err: any) {
      setError(err.message || "Erreur lors de la creation du compte");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/3 w-80 h-80 bg-[#CE1126]/8 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/3 right-1/3 w-64 h-64 bg-[#F5A623]/6 rounded-full blur-[100px]" />
      </div>

      <header className="glass border-b border-border/50 relative z-10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/">
            <LogoLight />
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center px-4 py-12 relative z-10">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold">Creer un compte</h1>
            <p className="text-muted-foreground mt-2 text-sm">
              Suivez vos rendez-vous et factures
            </p>
          </div>

          <div className="glass rounded-2xl p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-destructive/10 text-destructive text-sm px-4 py-3 rounded-lg border border-destructive/20">
                  {error}
                </div>
              )}

              {[
                { name: "name", label: "Nom complet", type: "text", placeholder: "Jean Dupont" },
                { name: "email", label: "Adresse email", type: "email", placeholder: "votre@email.fr" },
                { name: "phone", label: "Telephone (optionnel)", type: "tel", placeholder: "+33 6 12 34 56 78" },
                { name: "password", label: "Mot de passe", type: "password", placeholder: "••••••••" },
                { name: "passwordConfirm", label: "Confirmer le mot de passe", type: "password", placeholder: "••••••••" },
              ].map(({ name, label, type, placeholder }) => (
                <div key={name}>
                  <label className="block text-sm font-medium mb-1.5">
                    {label}
                  </label>
                  <input
                    type={type}
                    name={name}
                    value={form[name as keyof typeof form]}
                    onChange={handleChange}
                    required={name !== "phone"}
                    placeholder={placeholder}
                    className="w-full px-3 py-2.5 bg-background/50 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#CE1126]/50 focus:border-[#CE1126]/50 transition-all"
                  />
                </div>
              ))}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full btn-gradient py-3 rounded-xl disabled:opacity-50"
              >
                {isLoading ? "Creation en cours..." : "Creer mon compte"}
              </button>
            </form>
          </div>

          <p className="text-center text-sm text-muted-foreground mt-4">
            Deja un compte ?{" "}
            <Link href="/connexion" className="text-gradient font-semibold hover:underline">
              Se connecter
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
