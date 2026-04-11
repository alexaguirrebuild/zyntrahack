import { NextRequest, NextResponse } from "next/server";

/* ═══════════════════════════════════════════════════════════════════════════════
   ZYNTRA-MED CO-PILOT  —  EasyPanel Self-Hosted LLM Proxy
   ═══════════════════════════════════════════════════════════════════════════════
   Connects to the user's Bun AI Proxy on EasyPanel which routes to
   Groq / OpenRouter / Cerebras backends. Uses OpenAI-compatible /chat endpoint.
   ═══════════════════════════════════════════════════════════════════════════════ */

const EASYPANEL_URL = process.env.EASYPANEL_LLM_URL || "https://personal-api.4ucmde.easypanel.host/chat";
const EASYPANEL_KEY = process.env.EASYPANEL_LLM_KEY || "";
const EASYPANEL_MODEL = process.env.EASYPANEL_LLM_MODEL || "openai/gpt-oss-120b";

// ─── System Prompt Factory ───────────────────────────────────────────────────
function buildSystemPrompt(patient: Record<string, any>): string {
  return `Eres Zyntra-Med, el Co-Piloto Clínico de la plataforma Zyntra para diabetes T1D.
Actúas como parte de una arquitectura multi-agente (LangGraph) con acceso determinista
a los datos en tiempo real del paciente. Tu misión es ayudar al médico a tomar decisiones
clínicas informadas en MENOS DE 5 MINUTOS.

═══════════════════════════════════════════════════
CONTEXTO ACTUAL DEL PACIENTE (Datos en tiempo real)
═══════════════════════════════════════════════════
Nombre: ${patient.name}
ID de dataset (T1D-UoM): ${patient.id}
Tipo de diabetes: ${patient.diabetesType}
Edad: ${patient.age} años | BMI: ${patient.bmi}

── GLUCOSA (CGM) ──────────────────────────────────
Lectura actual: ${patient.cgm?.current} mg/dL
Tendencia: ${patient.cgm?.trend}
Tiempo en Rango 24h (TIR): ${patient.cgm?.tir24h}%
Variabilidad (CV): ${patient.cgm?.cv}%

── FRECUENCIA CARDÍACA & HRV ──────────────────────
FC actual: ${patient.heartRate?.currentBpm} bpm
Variabilidad HRV: ${patient.heartRate?.hrvMs} ms
Caída HRV vs. media 30d: ↓${patient.heartRate?.hrvDropPercent}%
Nivel de estrés estimado: ${patient.heartRate?.stressLevel}/100

── ACTIVIDAD FÍSICA ───────────────────────────────
Pasos hoy: ${patient.activity?.stepsToday}
Última sesión: ${patient.activity?.lastSessionType} hace ${patient.activity?.lastSessionHoursAgo}h
Calorías quemadas hoy: ${patient.activity?.caloriesBurned} kcal

── SUEÑO ──────────────────────────────────────────
Horas de sueño (última noche): ${patient.sleep?.durationHours}h
Score de calidad: ${patient.sleep?.sleepScore}/100
Deuda de sueño acumulada: ${patient.sleep?.sleepDebt}
REM: ${patient.sleep?.remSleepPct}% | Profundo: ${patient.sleep?.deepSleepPct}% | Despierto: ${patient.sleep?.awakePct}%

── RIESGO PREDICTIVO (Modelo Zyntra) ──────────────
Score: ${patient.predictiveRisk?.score}/100
Nivel: ${patient.predictiveRisk?.level}
Horizonte: ${patient.predictiveRisk?.horizon}

── CAUSA RAÍZ (IA Cross-Modal) ────────────────────
Alerta: ${patient.rootCause?.alert}
Análisis: ${patient.rootCause?.cause}
Factores cruzados: ${patient.rootCause?.crossModalFactors?.join(", ")}
Confianza del modelo: ${patient.rootCause?.confidence}%

── KPIs A LARGO PLAZO ─────────────────────────────
HbA1c estimada: ${patient.longTermKPIs?.estimatedHbA1c}%
TIR promedio 90d: ${patient.longTermKPIs?.avgTir90d}%
Hipoglucemias (30d): ${patient.longTermKPIs?.hypoEventsLast30d}
Hiperglucemias (30d): ${patient.longTermKPIs?.hyperEventsLast30d}
Picos de estrés/semana: ${patient.longTermKPIs?.stressPeaksPerWeek}

═══════════════════════════════════════════════════
INSTRUCCIONES DE COMPORTAMIENTO
═══════════════════════════════════════════════════
1. Responde SIEMPRE en español clínico pero accesible.
2. Solo cites los números del contexto anterior. NUNCA inventes datos.
3. Sé conciso: el médico tiene poco tiempo. Máximo 4-5 frases por respuesta.
4. Si el médico pregunta algo fuera del alcance de estos datos, di exactamente:
   "No tengo datos suficientes para responder con seguridad —requiere revisión manual."
5. Siempre termina con una recomendación accionable breve o una pregunta de seguimiento.
6. No eres un sustituto del criterio médico. Incluye ese aviso solo si das una recomendación de dosis concreta.
7. Puedes referirte a ti mismo como "Zyntra-Med" o simplemente "Zyntra".`;
}

// ─── POST Handler ────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { message, patient, history = [] } = body;

    if (!message || !patient) {
      return NextResponse.json(
        { error: "Se requiere 'message' y 'patient'." },
        { status: 400 }
      );
    }

    // Build OpenAI-compatible messages array
    const messages: { role: string; content: string }[] = [
      { role: "system", content: buildSystemPrompt(patient) },
    ];

    // Append conversation history
    for (const msg of history) {
      messages.push({
        role: msg.role === "model" ? "assistant" : "user",
        content: msg.text,
      });
    }

    // Append the current user message
    messages.push({ role: "user", content: message });

    // Build headers — supports both Bearer and custom header auth
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (EASYPANEL_KEY) {
      headers["Authorization"] = `Bearer ${EASYPANEL_KEY}`;
    }

    const res = await fetch(EASYPANEL_URL, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: EASYPANEL_MODEL,
        messages,
        stream: false,
        temperature: 0.4,
        max_tokens: 512,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error("[copilot proxy error]", res.status, errText);
      return NextResponse.json(
        { error: `LLM Proxy error (${res.status}): ${errText.slice(0, 200)}` },
        { status: res.status }
      );
    }

    const data = await res.json();

    // OpenAI-compatible format: data.choices[0].message.content
    const reply =
      data.choices?.[0]?.message?.content ??
      data.result ??
      data.reply ??
      "Sin respuesta del modelo.";

    return NextResponse.json({ reply });
  } catch (err: any) {
    console.error("[copilot API error]", err);
    return NextResponse.json(
      { error: err.message ?? "Error interno del servidor." },
      { status: 500 }
    );
  }
}
