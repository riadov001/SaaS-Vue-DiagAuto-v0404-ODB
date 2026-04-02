import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link, useLocation } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function InterventionPage() {
  const params = useParams();
  const id = (params as any).id;
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    obdCodes: "",
    vehicleCondition: "",
    recommendations: "",
    technicianNotes: "",
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState<any>(null);

  const { data: appointment, isLoading } = useQuery({
    queryKey: ["appointment", id],
    queryFn: () => api.get<any>(`/appointments/${id}`),
  });

  useEffect(() => {
    if (appointment?.interventionSheet) {
      const sheet = appointment.interventionSheet;
      setForm({
        obdCodes: sheet.obdCodes || "",
        vehicleCondition: sheet.vehicleCondition || "",
        recommendations: sheet.recommendations || "",
        technicianNotes: sheet.technicianNotes || "",
      });
    }
  }, [appointment]);

  const saveMutation = useMutation({
    mutationFn: () => {
      const sheetId = appointment?.interventionSheet?.id;
      const body = { ...form };
      if (sheetId) {
        return api.put(`/intervention-sheets/${sheetId}`, body);
      } else {
        return api.post("/intervention-sheets", { ...body, appointmentId: id });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointment", id] });
      toast({ title: "Fiche enregistree" });
    },
    onError: (err: any) => toast({ title: err.message, variant: "destructive" }),
  });

  const analyzeObd = async () => {
    if (!form.obdCodes || !appointment) return;
    setIsAnalyzing(true);
    try {
      const result = await api.post<any>("/ai/analyze-obd", {
        obdCodes: form.obdCodes,
        vehicleMake: appointment.vehicleMake,
        vehicleModel: appointment.vehicleModel,
        vehicleYear: appointment.vehicleYear,
      });
      setAiResult(result);
      setForm((f) => ({
        ...f,
        vehicleCondition: result.severity || f.vehicleCondition,
        recommendations: result.recommendations?.join("\n") || f.recommendations,
      }));
    } catch (err: any) {
      toast({ title: err.message, variant: "destructive" });
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (!user || !["technician", "admin", "superadmin"].includes(user.role)) {
    navigate("/connexion");
    return null;
  }

  if (isLoading) {
    return (
      <AppLayout title="Fiche d'intervention">
        <div className="flex items-center justify-center h-48">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Fiche d'intervention">
      <div className="max-w-3xl space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href={user?.role === "technician" ? "/ma-tournee" : `/rendez-vous/${id}`}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h2 className="text-xl font-bold">
            {appointment?.vehicleYear} {appointment?.vehicleMake}{" "}
            {appointment?.vehicleModel}
          </h2>
        </div>

        {/* Vehicle info */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="font-semibold mb-3 text-sm uppercase tracking-wide text-muted-foreground">
            Vehicule
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ["Marque", appointment?.vehicleMake],
              ["Modele", appointment?.vehicleModel],
              ["Annee", appointment?.vehicleYear],
              ["Immatriculation", appointment?.vehiclePlate || "—"],
            ].map(([label, value]) => (
              <div key={label as string}>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="text-sm font-medium">{value}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 pt-3 border-t border-border">
            <p className="text-xs text-muted-foreground mb-1">Client</p>
            <p className="text-sm font-medium">{appointment?.customerName}</p>
            <p className="text-sm text-muted-foreground">
              {appointment?.customerAddress}
            </p>
            {appointment?.scheduledAt && (
              <p className="text-xs text-muted-foreground mt-1">
                {formatDateTime(appointment.scheduledAt)}
              </p>
            )}
          </div>
        </div>

        {/* Intervention form */}
        <div className="bg-card border border-border rounded-xl p-5 space-y-4">
          <h3 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">
            Fiche d'intervention
          </h3>

          {/* OBD Codes */}
          <div>
            <label className="block text-sm font-medium mb-1.5">
              Codes OBD detectes
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.obdCodes}
                onChange={(e) => setForm({ ...form, obdCodes: e.target.value })}
                placeholder="P0300, P0420, ..."
                className="flex-1 px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <button
                onClick={analyzeObd}
                disabled={isAnalyzing || !form.obdCodes}
                className="flex items-center gap-1.5 bg-primary text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {isAnalyzing && <Loader2 className="w-4 h-4 animate-spin" />}
                Analyser IA
              </button>
            </div>
          </div>

          {/* AI Result */}
          {aiResult && (
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
              <p className="text-xs font-semibold text-primary mb-2">
                Analyse IA
              </p>
              <p className="text-sm">{aiResult.analysis}</p>
              {aiResult.recommendations?.length > 0 && (
                <ul className="mt-2 list-disc pl-4 space-y-0.5">
                  {aiResult.recommendations.map((r: string, i: number) => (
                    <li key={i} className="text-xs text-muted-foreground">
                      {r}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Vehicle condition */}
          <div>
            <label className="block text-sm font-medium mb-1.5">
              Etat du vehicule
            </label>
            <select
              value={form.vehicleCondition}
              onChange={(e) =>
                setForm({ ...form, vehicleCondition: e.target.value })
              }
              className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
            >
              <option value="">Selectionnez...</option>
              <option value="low">Faible — Aucune action urgente</option>
              <option value="medium">Modere — A surveiller</option>
              <option value="high">Eleve — Intervention recommandee</option>
              <option value="critical">Critique — Intervention urgente</option>
            </select>
          </div>

          {/* Recommendations */}
          <div>
            <label className="block text-sm font-medium mb-1.5">
              Recommandations au client
            </label>
            <textarea
              value={form.recommendations}
              onChange={(e) =>
                setForm({ ...form, recommendations: e.target.value })
              }
              placeholder="Recommandations suite au diagnostic..."
              rows={3}
              className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            />
          </div>

          {/* Technician notes */}
          <div>
            <label className="block text-sm font-medium mb-1.5">
              Notes technicien (internes)
            </label>
            <textarea
              value={form.technicianNotes}
              onChange={(e) =>
                setForm({ ...form, technicianNotes: e.target.value })
              }
              placeholder="Notes internes, kilometrage, observations..."
              rows={3}
              className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            />
          </div>

          <button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            className="flex items-center gap-2 bg-primary text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {saveMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Enregistrer la fiche
          </button>
        </div>
      </div>
    </AppLayout>
  );
}
