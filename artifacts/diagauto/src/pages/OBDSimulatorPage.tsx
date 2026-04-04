import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Gauge, Zap, Thermometer, Fuel, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

interface OBDData {
  rpm: number;
  speed: number;
  coolantTemp: number;
  fuelLevel: number;
}

const BASE_URL = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function OBDSimulatorPage() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [data, setData] = useState<OBDData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${BASE_URL}/api/obd-data`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: OBDData = await res.json();
      setData(json);
    } catch (err) {
      setError("Impossible de récupérer les données OBD-II.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  if (!user || user.role !== "superadmin") {
    navigate("/connexion");
    return null;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 gap-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-foreground mb-1">
          Données OBD-II simulées
        </h1>
        <p className="text-muted-foreground text-sm">
          Simulation en temps réel sans câble ELM327
        </p>
      </div>

      {error && (
        <p className="text-destructive text-sm">{error}</p>
      )}

      {loading && !data && (
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      )}

      {data && (
        <div className="grid grid-cols-2 gap-4 w-full max-w-lg">
          <MetricCard
            icon={<Zap className="w-5 h-5 text-yellow-400" />}
            label="Régime moteur"
            value={`${data.rpm}`}
            unit="RPM"
            color="yellow"
          />
          <MetricCard
            icon={<Gauge className="w-5 h-5 text-blue-400" />}
            label="Vitesse"
            value={`${data.speed}`}
            unit="km/h"
            color="blue"
          />
          <MetricCard
            icon={<Thermometer className="w-5 h-5 text-red-400" />}
            label="Température moteur"
            value={`${data.coolantTemp}`}
            unit="°C"
            color="red"
          />
          <MetricCard
            icon={<Fuel className="w-5 h-5 text-green-400" />}
            label="Niveau carburant"
            value={`${data.fuelLevel}`}
            unit="%"
            color="green"
          />
        </div>
      )}

      <div className="flex gap-3">
        <Button onClick={fetchData} disabled={loading} variant="outline">
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Actualiser
        </Button>
        <Button
          onClick={() => setAutoRefresh((v) => !v)}
          variant={autoRefresh ? "default" : "secondary"}
        >
          {autoRefresh ? "Arrêter l'auto-actualisation" : "Auto-actualisation (2s)"}
        </Button>
      </div>
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  unit,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit: string;
  color: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 flex flex-col gap-2 shadow-sm">
      <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium uppercase tracking-wide">
        {icon}
        {label}
      </div>
      <div className="flex items-end gap-1 mt-1">
        <span className="text-4xl font-bold text-foreground">{value}</span>
        <span className="text-muted-foreground text-sm mb-1">{unit}</span>
      </div>
    </div>
  );
}
