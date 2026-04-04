import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import {
  calculatePrice,
  createAppointment,
  createCheckout,
} from "@workspace/api-client-react";
import { formatPrice } from "@/lib/utils";
import { LogoLight } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CarCombobox } from "@/components/CarCombobox";
import { AddressAutocomplete } from "@/components/AddressAutocomplete";
import { CAR_MAKE_NAMES, getModelsForMake } from "@/lib/car-data";
import { MapPin, Car, User, Loader2, CheckCircle } from "lucide-react";

interface PriceResult {
  priceEuroCents: number;
  distanceKm: number;
  customerLat?: number | null;
  customerLng?: number | null;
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

  const handleCalculatePrice = async (address: string) => {
    if (!address.trim()) return;
    setIsPricingLoading(true);
    try {
      const result = await calculatePrice({ customerAddress: address });
      setPriceResult(result);
    } catch {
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
    if (!vehicleForm.make || !vehicleForm.model) return;
    setStep("address");
  };

  const handleAddressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!priceResult && addressForm.address.trim()) {
      await handleCalculatePrice(addressForm.address);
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
      const appointment = await createAppointment({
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

      const checkout = await createCheckout({ appointmentId: appointment.id });
      window.location.href = checkout.url;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erreur lors de la création du rendez-vous",
      );
      setIsLoading(false);
    }
  };

  const steps: { id: Step; label: string }[] = [
    { id: "vehicle", label: "Véhicule" },
    { id: "address", label: "Adresse" },
    { id: "contact", label: "Contact" },
    { id: "summary", label: "Résumé" },
  ];

  const currentStepIndex = steps.findIndex((s) => s.id === step);

  const inputClass =
    "w-full px-3 py-2.5 bg-background/50 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#CE1126]/50 focus:border-[#CE1126]/50 transition-all";

  const availableModels = getModelsForMake(vehicleForm.make);

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/3 w-72 h-72 bg-[#CE1126]/6 rounded-full blur-[100px]" />
        <div className="absolute bottom-1/3 right-1/4 w-56 h-56 bg-[#F5A623]/5 rounded-full blur-[80px]" />
      </div>

      <header className="glass sticky top-0 z-10 border-b border-border/50">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <LogoLight />
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Retour
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-8 relative z-10">
        {/* Step indicator */}
        <div className="flex items-center justify-between mb-8">
          {steps.map((s, i) => (
            <div key={s.id} className="flex items-center flex-1">
              <div className="flex flex-col items-center">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                    i < currentStepIndex
                      ? "btn-gradient"
                      : i === currentStepIndex
                        ? "btn-gradient ring-4 ring-[#CE1126]/20"
                        : "glass text-muted-foreground"
                  }`}
                >
                  {i < currentStepIndex ? (
                    <CheckCircle className="w-4 h-4" />
                  ) : (
                    i + 1
                  )}
                </div>
                <span className="text-xs mt-1.5 text-muted-foreground hidden sm:block">
                  {s.label}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div
                  className={`h-0.5 flex-1 mx-2 rounded transition-colors ${
                    i < currentStepIndex
                      ? "bg-gradient-to-r from-[#CE1126] to-[#F5A623]"
                      : "bg-border"
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        <div className="glass rounded-2xl p-6">
          {/* Step 1: Vehicle */}
          {step === "vehicle" && (
            <form onSubmit={handleVehicleSubmit} className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#CE1126]/20 to-[#F5A623]/20 flex items-center justify-center">
                  <Car className="w-5 h-5 text-[#CE1126]" />
                </div>
                <h2 className="text-lg font-bold">Informations du véhicule</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Marque *</label>
                  <CarCombobox
                    value={vehicleForm.make}
                    onChange={(make) => {
                      setVehicleForm({ ...vehicleForm, make, model: "" });
                    }}
                    options={CAR_MAKE_NAMES}
                    placeholder="Renault, Peugeot..."
                    className={inputClass}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Modèle *</label>
                  <CarCombobox
                    value={vehicleForm.model}
                    onChange={(model) => setVehicleForm({ ...vehicleForm, model })}
                    options={availableModels}
                    placeholder="Clio, 308..."
                    className={inputClass}
                    required
                    disabled={!vehicleForm.make}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Année *</label>
                  <input
                    type="number"
                    value={vehicleForm.year}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, year: e.target.value })}
                    required
                    min={1990}
                    max={new Date().getFullYear()}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Immatriculation</label>
                  <input
                    type="text"
                    value={vehicleForm.plate}
                    onChange={(e) =>
                      setVehicleForm({ ...vehicleForm, plate: e.target.value })
                    }
                    placeholder="AA-123-BB"
                    className={inputClass}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={!vehicleForm.make || !vehicleForm.model}
                className="w-full btn-gradient py-3 rounded-xl mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continuer
              </button>
            </form>
          )}

          {/* Step 2: Address & Date */}
          {step === "address" && (
            <form onSubmit={handleAddressSubmit} className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#CE1126]/20 to-[#F5A623]/20 flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-[#CE1126]" />
                </div>
                <h2 className="text-lg font-bold">Adresse et date</h2>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">
                  Adresse d'intervention *
                </label>
                <AddressAutocomplete
                  value={addressForm.address}
                  onChange={(val) => {
                    setAddressForm({ ...addressForm, address: val });
                    setPriceResult(null);
                  }}
                  onSelect={(address) => {
                    setAddressForm((f) => ({ ...f, address }));
                    handleCalculatePrice(address);
                  }}
                  className={inputClass}
                  required
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Le prix sera calculé en fonction de votre adresse
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">
                  Date et heure souhaitées
                </label>
                <input
                  type="datetime-local"
                  value={addressForm.scheduledAt}
                  onChange={(e) =>
                    setAddressForm({ ...addressForm, scheduledAt: e.target.value })
                  }
                  min={new Date().toISOString().slice(0, 16)}
                  className={inputClass}
                />
              </div>

              {isPricingLoading ? (
                <div className="glass rounded-xl p-4 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#CE1126]" />
                  <span className="text-sm text-muted-foreground">Calcul du prix en cours...</span>
                </div>
              ) : priceResult ? (
                <div className="glass rounded-xl p-4 border border-[#CE1126]/20">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Distance estimée</span>
                    <span className="text-sm font-medium">{priceResult.distanceKm} km</span>
                  </div>
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-sm text-muted-foreground">Forfait de base</span>
                    <span className="text-sm">
                      {formatPrice(priceResult.breakdown.baseFeeCents)}
                    </span>
                  </div>
                  {priceResult.breakdown.distanceFeeCents > 0 && (
                    <div className="flex justify-between items-center mt-1">
                      <span className="text-sm text-muted-foreground">Supplément kilométrage</span>
                      <span className="text-sm">
                        {formatPrice(priceResult.breakdown.distanceFeeCents)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-border/50">
                    <span className="font-bold">Total TTC</span>
                    <span className="font-black text-gradient text-lg">
                      {formatPrice(priceResult.priceEuroCents)}
                    </span>
                  </div>
                </div>
              ) : null}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep("vehicle")}
                  className="flex-1 glass font-semibold py-3 rounded-xl hover:bg-white/10 transition-all"
                >
                  Retour
                </button>
                <button
                  type="submit"
                  disabled={isPricingLoading || !addressForm.address.trim()}
                  className="flex-1 btn-gradient py-3 rounded-xl disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isPricingLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Calcul...
                    </>
                  ) : (
                    "Continuer"
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Step 3: Contact */}
          {step === "contact" && (
            <form onSubmit={handleContactSubmit} className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#CE1126]/20 to-[#F5A623]/20 flex items-center justify-center">
                  <User className="w-5 h-5 text-[#CE1126]" />
                </div>
                <h2 className="text-lg font-bold">Vos coordonnées</h2>
              </div>
              {[
                { name: "name", label: "Nom complet *", type: "text", placeholder: "Jean Dupont" },
                { name: "email", label: "Email *", type: "email", placeholder: "votre@email.fr" },
                { name: "phone", label: "Téléphone", type: "tel", placeholder: "+33 6 12 34 56 78" },
              ].map(({ name, label, type, placeholder }) => (
                <div key={name}>
                  <label className="block text-sm font-medium mb-1.5">{label}</label>
                  <input
                    type={type}
                    value={contactForm[name as keyof typeof contactForm]}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, [name]: e.target.value })
                    }
                    required={label.endsWith("*")}
                    placeholder={placeholder}
                    className={inputClass}
                  />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium mb-1.5">Notes (optionnel)</label>
                <textarea
                  value={contactForm.notes}
                  onChange={(e) =>
                    setContactForm({ ...contactForm, notes: e.target.value })
                  }
                  placeholder="Symptômes, informations complémentaires..."
                  rows={3}
                  className={`${inputClass} resize-none`}
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep("address")}
                  className="flex-1 glass font-semibold py-3 rounded-xl hover:bg-white/10 transition-all"
                >
                  Retour
                </button>
                <button type="submit" className="flex-1 btn-gradient py-3 rounded-xl">
                  Continuer
                </button>
              </div>
            </form>
          )}

          {/* Step 4: Summary */}
          {step === "summary" && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold mb-4">Récapitulatif</h2>

              {error && (
                <div className="bg-destructive/10 text-destructive text-sm px-4 py-3 rounded-lg border border-destructive/20">
                  {error}
                </div>
              )}

              <div className="space-y-3">
                <div className="glass rounded-xl p-4">
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                    Véhicule
                  </h3>
                  <p className="font-semibold">
                    {vehicleForm.year} {vehicleForm.make} {vehicleForm.model}
                  </p>
                  {vehicleForm.plate && (
                    <p className="text-sm text-muted-foreground">{vehicleForm.plate}</p>
                  )}
                </div>

                <div className="glass rounded-xl p-4">
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                    Lieu d'intervention
                  </h3>
                  <p className="font-semibold">{addressForm.address}</p>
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

                <div className="glass rounded-xl p-4">
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                    Contact
                  </h3>
                  <p className="font-semibold">{contactForm.name}</p>
                  <p className="text-sm text-muted-foreground">{contactForm.email}</p>
                  {contactForm.phone && (
                    <p className="text-sm text-muted-foreground">{contactForm.phone}</p>
                  )}
                </div>

                {priceResult && (
                  <div className="glass rounded-xl p-4 glow-gold">
                    <div className="flex justify-between items-center">
                      <span className="font-bold">Montant à régler</span>
                      <span className="font-black text-gradient text-xl">
                        {formatPrice(priceResult.priceEuroCents)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-3 mt-2">
                <button
                  onClick={() => setStep("contact")}
                  className="flex-1 glass font-semibold py-3 rounded-xl hover:bg-white/10 transition-all"
                >
                  Modifier
                </button>
                <button
                  onClick={handleBooking}
                  disabled={isLoading}
                  className="flex-1 btn-gradient py-3 rounded-xl disabled:opacity-50 flex items-center justify-center gap-2"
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
