import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { formatPrice } from "@/lib/utils";
import { Wrench, MapPin, Car, User, Loader2, CheckCircle } from "lucide-react";

interface PriceResult {
  priceEuroCents: number;
  distanceKm: number;
  customerLat: number | null;
  customerLng: number | null;
  breakdown: {
    baseFeeCents: number;
    distanceFeeCents: number;
    totalCents: number;
  };
}

type Step = "vehicle" | "address" | "contact" | "summary";

export default function BookingPage() {
  const { user } = useAuth();
  const [, navigate] = useLocation();

  const [step, setStep] = useState<Step>("vehicle");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const [vehicleForm, setVehicleForm] = useState({
    make: "",
    model: "",
    year: new Date().getFullYear().toString(),
    plate: "",
  });

  const [addressForm, setAddressForm] = useState({
    address: "",
    scheduledAt: "",
  });

  const [contactForm, setContactForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    notes: "",
  });

  const [priceResult, setPriceResult] = useState<PriceResult | null>(null);
  const [isPricingLoading, setIsPricingLoading] = useState(false);

  const calculatePrice = async (address: string) => {
    if (!address.trim()) return;
    setIsPricingLoading(true);
    try {
      const result = await api.post<PriceResult>("/pricing/calculate", {
        customerAddress: address,
      });
      setPriceResult(result);
    } catch (err: any) {
      // Default price if geocoding fails
      setPriceResult({
        priceEuroCents: 2900,
        distanceKm: 0,
        customerLat: null,
        customerLng: null,
        breakdown: { baseFeeCents: 2900, distanceFeeCents: 0, totalCents: 2900 },
      });
    } finally {
      setIsPricingLoading(false);
    }
  };

  const handleVehicleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep("address");
  };

  const handleAddressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!priceResult) {
      await calculatePrice(addressForm.address);
    }
    setStep("contact");
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep("summary");
  };

  const handleBooking = async () => {
    if (!priceResult) return;
    setIsLoading(true);
    setError("");

    try {
      // Create appointment
      const appointment = await api.post<{ id: string }>("/appointments", {
        vehicleMake: vehicleForm.make,
        vehicleModel: vehicleForm.model,
        vehicleYear: parseInt(vehicleForm.year),
        vehiclePlate: vehicleForm.plate || undefined,
        customerName: contactForm.name,
        customerEmail: contactForm.email,
        customerPhone: contactForm.phone || undefined,
        customerAddress: addressForm.address,
        scheduledAt: addressForm.scheduledAt || undefined,
        notes: contactForm.notes || undefined,
        priceEuroCents: priceResult.priceEuroCents,
      });

      // Create Stripe checkout session
      const checkout = await api.post<{ url: string }>("/payments/create-checkout", {
        appointmentId: appointment.id,
      });

      window.location.href = checkout.url;
    } catch (err: any) {
      setError(err.message || "Erreur lors de la creation du rendez-vous");
      setIsLoading(false);
    }
  };

  const steps: { id: Step; label: string }[] = [
    { id: "vehicle", label: "Vehicule" },
    { id: "address", label: "Adresse" },
    { id: "contact", label: "Contact" },
    { id: "summary", label: "Recapitulatif" },
  ];

  const currentStepIndex = steps.findIndex((s) => s.id === step);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <header className="border-b border-border bg-white sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Wrench className="w-4 h-4 text-white" />
            </div>
            <span className="text-xl font-bold text-foreground">DiagAuto</span>
          </Link>
          <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
            Retour
          </Link>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Progress steps */}
        <div className="flex items-center justify-between mb-8">
          {steps.map((s, i) => (
            <div key={s.id} className="flex items-center">
              <div className="flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                    i < currentStepIndex
                      ? "bg-primary text-white"
                      : i === currentStepIndex
                        ? "bg-primary text-white ring-4 ring-primary/20"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  {i < currentStepIndex ? (
                    <CheckCircle className="w-4 h-4" />
                  ) : (
                    i + 1
                  )}
                </div>
                <span className="text-xs mt-1 text-muted-foreground hidden sm:block">
                  {s.label}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div
                  className={`h-0.5 flex-1 mx-2 transition-colors ${
                    i < currentStepIndex ? "bg-primary" : "bg-muted"
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
          {/* Step 1: Vehicle */}
          {step === "vehicle" && (
            <form onSubmit={handleVehicleSubmit} className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <Car className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-semibold">Informations du vehicule</h2>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Marque *</label>
                  <input
                    type="text"
                    value={vehicleForm.make}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, make: e.target.value })}
                    required
                    placeholder="Renault, Peugeot..."
                    className="w-full px-3 py-2.5 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Modele *</label>
                  <input
                    type="text"
                    value={vehicleForm.model}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, model: e.target.value })}
                    required
                    placeholder="Clio, 308..."
                    className="w-full px-3 py-2.5 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Annee *</label>
                  <input
                    type="number"
                    value={vehicleForm.year}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, year: e.target.value })}
                    required
                    min={1990}
                    max={new Date().getFullYear()}
                    className="w-full px-3 py-2.5 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Immatriculation</label>
                  <input
                    type="text"
                    value={vehicleForm.plate}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, plate: e.target.value })}
                    placeholder="AA-123-BB"
                    className="w-full px-3 py-2.5 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full bg-primary text-white font-semibold py-2.5 rounded-lg hover:bg-primary/90 transition-colors mt-2"
              >
                Continuer
              </button>
            </form>
          )}

          {/* Step 2: Address */}
          {step === "address" && (
            <form onSubmit={handleAddressSubmit} className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <MapPin className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-semibold">Adresse et date</h2>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">
                  Adresse d'intervention *
                </label>
                <input
                  type="text"
                  value={addressForm.address}
                  onChange={(e) => setAddressForm({ ...addressForm, address: e.target.value })}
                  onBlur={(e) => calculatePrice(e.target.value)}
                  required
                  placeholder="15 rue de la Paix, 75001 Paris"
                  className="w-full px-3 py-2.5 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Le prix sera calcule en fonction de votre adresse
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">
                  Date et heure souhaitees
                </label>
                <input
                  type="datetime-local"
                  value={addressForm.scheduledAt}
                  onChange={(e) => setAddressForm({ ...addressForm, scheduledAt: e.target.value })}
                  min={new Date().toISOString().slice(0, 16)}
                  className="w-full px-3 py-2.5 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              {/* Price preview */}
              {isPricingLoading ? (
                <div className="bg-muted/50 rounded-xl p-4 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span className="text-sm text-muted-foreground">Calcul du prix...</span>
                </div>
              ) : priceResult ? (
                <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Distance estimee</span>
                    <span className="text-sm font-medium">{priceResult.distanceKm} km</span>
                  </div>
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-sm text-muted-foreground">Forfait de base</span>
                    <span className="text-sm">{formatPrice(priceResult.breakdown.baseFeeCents)}</span>
                  </div>
                  {priceResult.breakdown.distanceFeeCents > 0 && (
                    <div className="flex justify-between items-center mt-1">
                      <span className="text-sm text-muted-foreground">Supplement kilometrage</span>
                      <span className="text-sm">{formatPrice(priceResult.breakdown.distanceFeeCents)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-primary/20">
                    <span className="font-semibold text-foreground">Total TTC</span>
                    <span className="font-bold text-primary text-lg">
                      {formatPrice(priceResult.priceEuroCents)}
                    </span>
                  </div>
                </div>
              ) : null}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep("vehicle")}
                  className="flex-1 border border-border text-foreground font-semibold py-2.5 rounded-lg hover:bg-muted transition-colors"
                >
                  Retour
                </button>
                <button
                  type="submit"
                  className="flex-2 flex-1 bg-primary text-white font-semibold py-2.5 rounded-lg hover:bg-primary/90 transition-colors"
                >
                  Continuer
                </button>
              </div>
            </form>
          )}

          {/* Step 3: Contact */}
          {step === "contact" && (
            <form onSubmit={handleContactSubmit} className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <User className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-semibold">Vos coordonnees</h2>
              </div>
              {[
                { name: "name", label: "Nom complet *", type: "text", placeholder: "Jean Dupont" },
                { name: "email", label: "Email *", type: "email", placeholder: "votre@email.fr" },
                { name: "phone", label: "Telephone", type: "tel", placeholder: "+33 6 12 34 56 78" },
              ].map(({ name, label, type, placeholder }) => (
                <div key={name}>
                  <label className="block text-sm font-medium mb-1.5">{label}</label>
                  <input
                    type={type}
                    value={contactForm[name as keyof typeof contactForm]}
                    onChange={(e) => setContactForm({ ...contactForm, [name]: e.target.value })}
                    required={label.endsWith("*")}
                    placeholder={placeholder}
                    className="w-full px-3 py-2.5 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium mb-1.5">Notes (optionnel)</label>
                <textarea
                  value={contactForm.notes}
                  onChange={(e) => setContactForm({ ...contactForm, notes: e.target.value })}
                  placeholder="Symptomes, informations complementaires..."
                  rows={3}
                  className="w-full px-3 py-2.5 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep("address")}
                  className="flex-1 border border-border text-foreground font-semibold py-2.5 rounded-lg hover:bg-muted transition-colors"
                >
                  Retour
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-primary text-white font-semibold py-2.5 rounded-lg hover:bg-primary/90 transition-colors"
                >
                  Continuer
                </button>
              </div>
            </form>
          )}

          {/* Step 4: Summary */}
          {step === "summary" && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold mb-4">Recapitulatif</h2>

              {error && (
                <div className="bg-destructive/10 text-destructive text-sm px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}

              <div className="space-y-3">
                <div className="bg-muted/50 rounded-xl p-4">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                    Vehicule
                  </h3>
                  <p className="font-medium">{vehicleForm.year} {vehicleForm.make} {vehicleForm.model}</p>
                  {vehicleForm.plate && <p className="text-sm text-muted-foreground">{vehicleForm.plate}</p>}
                </div>

                <div className="bg-muted/50 rounded-xl p-4">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                    Lieu d'intervention
                  </h3>
                  <p className="font-medium">{addressForm.address}</p>
                  {addressForm.scheduledAt && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {new Date(addressForm.scheduledAt).toLocaleDateString("fr-FR", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  )}
                </div>

                <div className="bg-muted/50 rounded-xl p-4">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                    Contact
                  </h3>
                  <p className="font-medium">{contactForm.name}</p>
                  <p className="text-sm text-muted-foreground">{contactForm.email}</p>
                  {contactForm.phone && <p className="text-sm text-muted-foreground">{contactForm.phone}</p>}
                </div>

                {priceResult && (
                  <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-foreground">Montant a regler</span>
                      <span className="font-bold text-primary text-xl">
                        {formatPrice(priceResult.priceEuroCents)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-3 mt-2">
                <button
                  onClick={() => setStep("contact")}
                  className="flex-1 border border-border text-foreground font-semibold py-2.5 rounded-lg hover:bg-muted transition-colors"
                >
                  Modifier
                </button>
                <button
                  onClick={handleBooking}
                  disabled={isLoading}
                  className="flex-1 bg-primary text-white font-semibold py-2.5 rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Redirection...
                    </>
                  ) : (
                    "Payer maintenant"
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
