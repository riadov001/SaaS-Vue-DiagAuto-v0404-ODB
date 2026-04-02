import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/lib/auth";
import {
  useGetObdConfig,
  useUpdateObdConfig,
  getGetObdConfigQueryKey,
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Save } from "lucide-react";

export default function OBDConfigPage() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    cableName: "ELM327",
    cableModel: "v2.1",
    adapterType: "Bluetooth",
    baseAddress: "",
    baseLat: "",
    baseLng: "",
  });

  const { data: config, isLoading } = useGetObdConfig();

  useEffect(() => {
    if (config) {
      setForm({
        cableName: config.cableName || "ELM327",
        cableModel: config.cableModel || "v2.1",
        adapterType: config.adapterType || "Bluetooth",
        baseAddress: config.baseAddress || "",
        baseLat: config.baseLat?.toString() || "",
        baseLng: config.baseLng?.toString() || "",
      });
    }
  }, [config]);

  const updateMutation = useUpdateObdConfig({
    mutation: {
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: getGetObdConfigQueryKey() });
        toast({ title: "Configuration mise a jour" });
      },
      onError: (err) => {
        toast({ title: err instanceof Error ? err.message : "Erreur", variant: "destructive" });
      },
    },
  });

  if (!user || user.role !== "superadmin") {
    navigate("/connexion");
    return null;
  }

  return (
    <AppLayout title="Configuration OBD">
      <div className="max-w-2xl">
        <p className="text-sm text-muted-foreground mb-6">
          Configurez le materiel OBD utilise par vos techniciens et definissez la
          base de depart pour le calcul des distances.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateMutation.mutate({
              data: {
                cableName: form.cableName,
                cableModel: form.cableModel,
                adapterType: form.adapterType,
                baseAddress: form.baseAddress,
                baseLat: form.baseLat ? parseFloat(form.baseLat) : undefined,
                baseLng: form.baseLng ? parseFloat(form.baseLng) : undefined,
              },
            });
          }}
          className="space-y-6"
        >
          <div className="bg-card border border-border rounded-xl p-5">
            <h3 className="font-semibold mb-4 text-sm uppercase tracking-wide text-muted-foreground">
              Materiel OBD
            </h3>
            <div className="grid sm:grid-cols-3 gap-4">
              {[
                { name: "cableName", label: "Nom du cable", placeholder: "ELM327" },
                { name: "cableModel", label: "Modele", placeholder: "v2.1" },
                { name: "adapterType", label: "Type d'adaptateur", placeholder: "Bluetooth" },
              ].map(({ name, label, placeholder }) => (
                <div key={name}>
                  <label className="block text-sm font-medium mb-1.5">{label}</label>
                  <input
                    type="text"
                    value={form[name as keyof typeof form]}
                    onChange={(e) => setForm({ ...form, [name]: e.target.value })}
                    placeholder={placeholder}
                    className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-5">
            <h3 className="font-semibold mb-4 text-sm uppercase tracking-wide text-muted-foreground">
              Point de depart (base)
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              Cette adresse est utilisee pour calculer la distance jusqu'au client et
              determiner le tarif kilometrique.
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Adresse de la base</label>
                <input
                  type="text"
                  value={form.baseAddress}
                  onChange={(e) => setForm({ ...form, baseAddress: e.target.value })}
                  placeholder="Paris, France"
                  className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    value={form.baseLat}
                    onChange={(e) => setForm({ ...form, baseLat: e.target.value })}
                    placeholder="48.8566"
                    className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    value={form.baseLng}
                    onChange={(e) => setForm({ ...form, baseLng: e.target.value })}
                    placeholder="2.3522"
                    className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={updateMutation.isPending}
            className="flex items-center gap-2 bg-primary text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {updateMutation.isPending ? "Enregistrement..." : "Enregistrer"}
          </button>
        </form>
      </div>
    </AppLayout>
  );
}
