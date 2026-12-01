<img src=".github/assets/banner.png" alt="Zyntra: predictive metabolic intelligence for type 1 diabetes. HSIL Harvard Hackathon 2026, Madrid Hub." width="100%">

<div align="center">

[![HSIL Harvard Hackathon 2026](https://img.shields.io/badge/HSIL%20Harvard%20Hackathon-2026%20%C2%B7%20Madrid%20Hub-67F1DC?style=for-the-badge&labelColor=0A1424)](#team)
[![Next.js 14](https://img.shields.io/badge/Next.js-14-67F1DC?style=for-the-badge&logo=nextdotjs&logoColor=white&labelColor=0A1424)](https://nextjs.org)
[![Prisma](https://img.shields.io/badge/Prisma-Postgres-67F1DC?style=for-the-badge&logo=prisma&logoColor=white&labelColor=0A1424)](https://www.prisma.io)
[![License MIT](https://img.shields.io/badge/License-MIT-67F1DC?style=for-the-badge&labelColor=0A1424)](LICENSE)

</div>

---

A person with type 1 diabetes decides insulin, food and exercise all day with a glucose reading that only tells them where they are **now**.

**Zyntra is the layer that tells them where they are going.** It ingests continuous glucose and wearable signals behind consent gating, keeps a personal baseline and forecasts hypo and hyper risk 12 to 72 hours ahead, with a coach that explains it in plain words and can say it out loud.

```
  ● FreeStyle Libre + Fitbit  →  /api/ingest  (consent check · field-level encryption · audit log)
  │
  ● DataAgent    cleans and windows the signals against the patient baseline
  │
  ● RiskAgent    runs 8 trained models: hypo 12/24 h · hyper 24/72 h · instability · time-in-range drop
  │
  ● CoachAgent   turns the scores into one clear action
  │
  ✓ Dashboard card · chat with voice input · spoken alert (ElevenLabs) · lock-screen alert
```

## How it works

```mermaid
flowchart LR
    subgraph Sources["Wearables"]
        L["FreeStyle Libre<br/>via LibreLinkUp"]
        F["Fitbit<br/>sleep and activity"]
    end
    subgraph Core["Zyntra core"]
        I["/api/ingest<br/>consent gate · encryption · audit"]
        B[("Baseline<br/>per patient")]
        DA["DataAgent"]
        RA["RiskAgent<br/>8 ML models"]
        CA["CoachAgent"]
    end
    subgraph Out["Patient and clinician"]
        D["Dashboard + chat"]
        V["Spoken alert"]
        C["Clinician view (RBAC)"]
    end
    L --> I
    F --> I
    I --> DA
    DA <--> B
    DA --> RA --> CA
    CA --> D
    CA --> V
    RA --> C
```

| Risk model | Horizon |
|---|---|
| Hypoglycaemia | 12 h · 24 h |
| Hyperglycaemia | 24 h · 72 h |
| Glycaemic instability | 24 h · 72 h |
| Time-in-range drop | 24 h · 72 h |

Models live in [`ml/models/`](ml/models) and are trained with [`ml/train_logreg.py`](ml/train_logreg.py) on a synthetic T1DM dataset built from published Ohio T1DM statistics ([`ml/generate_synthetic.py`](ml/generate_synthetic.py)), while access to real clinical data is pending. They are a hackathon prototype, not a medical device.

## Security by design

| Control | How |
|---|---|
| **RBAC** | Roles ADMIN, CLINICIAN, PATIENT and SERVICE |
| **Consent gating** | Ingest checks the latest active consent of each patient |
| **Field-level encryption** | Sensitive signal values encrypted at rest with libsodium secretbox |
| **Rate limiting** | Per IP and route, 60 requests per minute |
| **Audit log** | Every ingestion and every risk computation is recorded |

## Quick Start

### 1. Start PostgreSQL

```bash
docker-compose up -d
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and set your secrets:

```env
DATABASE_URL="postgresql://zyntra:zyntra@localhost:5432/zyntra?schema=public"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-random-secret-here"
ZYNTRA_FIELD_ENCRYPTION_KEY="<base64 32 bytes>"
ELEVENLABS_API_KEY="<optional-for-voice-alerts>"
ELEVENLABS_VOICE_ID="EXAVITQu4vr4xnSDxMaL"
ELEVENLABS_MODEL_ID="eleven_multilingual_v2"
```

Generate encryption key:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### 4. Run Migrations

```bash
npx prisma migrate dev --name init
```

### 5. Seed Database (optional)

```bash
npm run seed
```

### 6. Start Dev Server

```bash
npm run dev
```

Open [http://localhost:3000/login](http://localhost:3000/login) and sign in with any email and password `hackathon-dev-only`.

### Optional: Voice chat + spoken risk alerts

- The dashboard supports microphone input in the Zyntra chat (browser speech recognition).
- Risk alerts and chat replies can be spoken with a female voice.
- If `ELEVENLABS_API_KEY` is configured, audio is generated with ElevenLabs via `/api/zyntra/voice`.
- If ElevenLabs is not configured or fails, the app falls back to the browser `speechSynthesis` voice.

## API Endpoints

All endpoints are under `/app-api/` and require authentication. Obtain a session cookie by signing in via the web UI or using NextAuth's CSRF-protected flow.

### Ingest Signal

```bash
curl -X POST http://localhost:3000/app-api/ingest \
  -H "Content-Type: application/json" \
  -H "Cookie: next-auth.session-token=<your-session-token>" \
  -d '{
    "patientId": "<PATIENT_ID>",
    "source": "CGM",
    "ts": "2025-06-15T10:30:00.000Z",
    "type": "cgm_glucose_mgdl",
    "value": 142,
    "unit": "mg/dL"
  }'
```

### Compute Baseline

```bash
curl -X POST http://localhost:3000/app-api/baseline \
  -H "Content-Type: application/json" \
  -H "Cookie: next-auth.session-token=<your-session-token>" \
  -d '{
    "patientId": "<PATIENT_ID>",
    "windowDays": 14
  }'
```

### Compute Risk Score

```bash
curl -X POST http://localhost:3000/app-api/risk \
  -H "Content-Type: application/json" \
  -H "Cookie: next-auth.session-token=<your-session-token>" \
  -d '{
    "patientId": "<PATIENT_ID>"
  }'
```

## Running Tests

```bash
npm test
```

## Project Structure

```
zyntra/
  app/                          # Next.js App Router pages
    (auth)/login/page.tsx       # Login page
    dashboard/page.tsx          # Dashboard (risk score viewer)
    app-api/                    # Route proxies (re-export from src/)
      ingest/route.ts
      risk/route.ts
      baseline/route.ts
    api/auth/[...nextauth]/     # NextAuth handler
    layout.tsx                  # Root layout
    globals.css                 # Design system
  src/
    server/
      auth/
        auth.ts                 # NextAuth configuration
        rbac.ts                 # Role-based access control
      db/
        prisma.ts               # Singleton PrismaClient
      security/
        crypto.ts               # Field-level encryption (libsodium)
        rateLimit.ts            # In-memory rate limiter
        audit.ts                # Audit event logger
      zyntra/
        engine.ts               # Risk scoring engine
        ingest.ts               # Signal ingestion logic
        schemas.ts              # Zod validation schemas
    app-api/                    # API route implementations
      ingest/route.ts
      risk/route.ts
      baseline/route.ts
  prisma/
    schema.prisma               # Data model
  scripts/
    seed.ts                     # Database seed
  tests/
    engine.test.ts              # Engine unit tests
  docker-compose.yml
  .env.example
```

## Data

The demo files in `data/raw/demo/` come from **T1D-UOM, a longitudinal multimodal dataset of type 1 diabetes** (Alsuhaymi et al., University of Manchester, 2025), published under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). DOI: [10.5281/zenodo.15806142](https://doi.org/10.5281/zenodo.15806142).

No real patient account, token or credential is stored in this repository. Local databases (`prisma/*.db`) are ignored by git.

## Team

Team project built at the **HSIL Harvard Hackathon 2026, Madrid Hub** (10-11 April 2026), with [Alex Aguirre](https://github.com/alexaguirrebuild) in the team.

## License

MIT. See [LICENSE](LICENSE).
