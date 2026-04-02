// AI-powered OBD diagnosis using Replit AI proxy (OpenAI-compatible)
import OpenAI from "openai";

function getOpenAIClient(): OpenAI {
  const baseURL = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
  const apiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
  if (!baseURL || !apiKey) {
    throw new Error(
      "AI_INTEGRATIONS_OPENAI_BASE_URL and AI_INTEGRATIONS_OPENAI_API_KEY must be set",
    );
  }
  return new OpenAI({ baseURL, apiKey });
}

export interface ObdAnalysis {
  analysis: string;
  severity: "low" | "medium" | "high" | "critical";
  recommendations: string[];
  estimatedRepairCost?: string;
}

export async function analyzeObdCodes(params: {
  obdCodes: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: number;
  mileage?: number;
}): Promise<ObdAnalysis> {
  const client = getOpenAIClient();

  const prompt = `Tu es un expert en diagnostic automobile. Analyse les codes OBD suivants pour le véhicule indiqué et fournis une analyse complète en français.

Véhicule: ${params.vehicleYear} ${params.vehicleMake} ${params.vehicleModel}${params.mileage ? ` (${params.mileage.toLocaleString("fr-FR")} km)` : ""}
Codes OBD: ${params.obdCodes}

Réponds UNIQUEMENT avec un objet JSON valide (sans markdown) ayant exactement cette structure:
{
  "analysis": "Description détaillée en français des problèmes détectés",
  "severity": "low|medium|high|critical",
  "recommendations": ["Recommandation 1", "Recommandation 2", ...],
  "estimatedRepairCost": "Fourchette de prix estimée en euros (ex: 150€ - 400€)"
}

Niveaux de sévérité:
- low: problème mineur, peut attendre
- medium: à traiter dans les prochaines semaines
- high: à traiter rapidement, risque de panne
- critical: à traiter immédiatement, risque pour la sécurité`;

  const response = await client.chat.completions.create({
    model: "gpt-5-mini",
    messages: [{ role: "user", content: prompt }],
    max_completion_tokens: 1024,
  });

  const content = response.choices[0]?.message?.content || "";

  try {
    const parsed = JSON.parse(content);
    return {
      analysis: parsed.analysis || "Analyse non disponible",
      severity: parsed.severity || "medium",
      recommendations: Array.isArray(parsed.recommendations)
        ? parsed.recommendations
        : [],
      estimatedRepairCost: parsed.estimatedRepairCost,
    };
  } catch {
    return {
      analysis: content || "Analyse non disponible",
      severity: "medium",
      recommendations: ["Consultez un technicien qualifié pour plus de détails"],
    };
  }
}
