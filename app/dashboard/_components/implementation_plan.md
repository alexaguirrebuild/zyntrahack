# Plan de Implementación: Zyntra Clinician Dashboard (Triage Predictivo)

Este documento detalla la arquitectura, el modelo de datos simulado y los pasos de ejecución para construir la "Torre de Control" operativa de Zyntra para médicos, enfocada en maximizar el impacto visual y reducir el tiempo de lectura mediante priorización predictiva y análisis multimodal (glucosa, ritmo cardíaco, actividad y sueño).

## Estructura de Datos Simulada (JSON basado en T1D-UoM)

Crearemos un mock robusto combinando CGM con métricas derivadas de wearables (ECG, Actividad, Sueño) para dar vida al caso de uso de Manchester.

```json
{
  "summary": {
    "highRiskPatients": 3,
    "systemAdherence": 94,
    "preventedEvents": 12,
    "totalPatients": 45
  },
  "patients": [
    {
      "id": "PT-2302",
      "name": "María García",
      "demographics": { "age": 28, "type": "T1D" },
      "predictiveRisk": {
        "score": 85,
        "level": "critical",
        "horizon": "24h"
      },
      "multimodalData": {
        "cgm": {
          "current": 67,
          "trend": "falling",
          "tir24h": 58,
          "history6h": [120, 115, 105, 90, 75, 67] // Para el Sparkline
        },
        "heartRate": { "variabilityDrop": true, "avgBpm": 82 },
        "activity": { "lastSession": "strenuous_strength", "hoursAgo": 2 },
        "sleep": { "duration": 4.5, "debt": "high" }
      },
      "rootCauseAnalysis": {
        "alert": "Riesgo 85% de hipoglucemia severa inminente.",
        "cause": "Caída del 30% en VFC detectada tras sesión de fuerza tardía, agravada por privación de sueño severa (4.5h)."
      },
      "longTermKPIs": {
        "estimatedHbA1c": 6.8,
        "avgTir90d": 72,
        "stressPeaksFreq": "3/semana"
      }
    }
    // ... más pacientes
  ]
}
```

## Manejo del Estado

El estado recaerá principalmente en el componente `ClinicianDashboard.tsx`:

1.  **Datos GLobales:** `patients` (array), `summary` (objeto). Ordenados derivada mente por `predictiveRisk.score` (descendente).
2.  **Selección para Triage:** `selectedPatient` (string/ID o null). Controla la visibilidad del "Informe de 5 Minutos" (Overlay).
3.  **Responsividad del Modal:** En escritorio, la lista y el overlay pueden vivir en un layout de columnas (ej. 2/3 para lista, 1/3 para overlay lateral fijo). En móvil (PWA), el overlay será de pantalla completa (`inset-0`, `z-50`) deslizable desde la derecha.

## Desglose de Componentes a Crear/Modificar

### Fase 1: Datos y Dependencias
- [NEW] Crear `/app/dashboard/_lib/mockManchesterData.ts` con la estructura explicada arriba.
- [NEW] Instalar `lucide-react`: Para iconografía profesional y consistente.

### Fase 2: HUD Global y Layout
- Modificar `ClinicianDashboard.tsx` actual.
- Mantener la cabecera responsiva actual PWA (Paddings seguros, logo).
- Implementar la parrilla superior de 3 tarjetas de impacto:
  - 🚨 Pacientes en Riesgo Alto
  - 📱 Adherencia Global al Sistema
  - 🛡️ Eventos Críticos Prevenidos

### Fase 3: Lista de Triage Predictivo
- Rediseñar la tabla actual en `ClinicianDashboard`.
- **Estrategia de Ordenación:** Siempre por `predictiveRisk.score`.
- **Items por fila:**
  - Identificador (Avatar/Inicial + ID).
  - Estado predictivo (Lucide Icon + Badge CSS: `critical`, `risk`, `stable`).
  - TIR con % codificado por colores.
  - Sparkline en miniatura (Recharts `<AreaChart/>` minúsculo modificado).
  - Botón (">") para desencadenar el Overlay.

### Fase 4: "El Informe de 5 Minutos" (Overlay Modal)
- Crear/Refactorizar sub-componente `PatientTriageOverlay`.
- Comportamiento Mobile-First: `fixed inset-0` con *safe-areas* y scroll interno habilitado (`overflow-y-auto no-scrollbar`).
- **Secciones internas:**
  - Cabecera fija con botón "Cerrar" y acciones ("Contactar a María").
  - **Sección A (Visual):** Reutilizar `CGMTraceChart` (adaptando los props para aceptar arrays estáticos si es necesario) e integrar el indicador numérico del TIR.
  - **Sección B (Causa Raíz IA):** Un bloque visualmente destacado estilo consola médica cruzando las variables (GLU + HR + ACT + SLP).
  - **Sección C (KPIs):** Grid de 3 estadios minimalistas para HbA1c, 90d TIR y picos de estrés.

## User Review Required

> [!WARNING]
> La instalación de dependencias modificará `package.json`. Se instalará `lucide-react` para suplir los iconos.
> 
> Actualmente el gráfico `CGMTraceChart` obtiene datos a través de peticiones HTTP en `/api/...`. Dado que estos datos multimodales son estructurados (Dataset T1D-UoM), propongo inyectar estos datos en el gráfico pasándolos directamente por "props" y saltándonos la API en la vista del Médico por simplicidad técnica durante la demo del Hackathon, ¿te parece correcto?

¿Apruebas este plan de arquitectura y procedo con la implementación detallada paso a paso?
