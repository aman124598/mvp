# Prompt & Knowledge Artifact Platform

A full-stack, scalable monorepo for managing AI prompts, outputs, documents, and emotion analysis.

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌──────────────────┐
│   Next.js Web   │────▶│   NestJS API    │────▶│  PostgreSQL DB   │
│  (Port 3000)    │     │  (Port 3001)    │     │  (Port 5432)     │
└─────────────────┘     └────────┬────────┘     └──────────────────┘
                                 │
                    ┌────────────▼────────────┐
                    │    Redis + BullMQ       │
                    │    (Port 6379)          │
                    └────────────┬────────────┘
                                 │
                    ┌────────────▼────────────┐     ┌──────────────────┐
                    │  Python Worker          │────▶│  MinIO Storage   │
                    │  FastAPI (Port 8000)    │     │  (Port 9000)     │
                    │                         │     └──────────────────┘
                    │  • PDF Extraction       │
                    │  • OCR (Tesseract)      │
                    │  • Emotion Analysis     │
                    │  • Language Detection   │
                    └─────────────────────────┘
```

## Project Structure

```
mvp/
├── apps/
│   ├── api/              # NestJS REST API
│   │   ├── src/
│   │   │   ├── prompts/      # Prompt CRUD + versioning
│   │   │   ├── outputs/      # Output storage + images
│   │   │   ├── sources/      # Source ingestion
│   │   │   ├── emotions/     # Emotion analysis queries
│   │   │   ├── storage/      # S3/MinIO/R2 service
│   │   │   ├── workers/      # BullMQ processors
│   │   │   └── prisma/       # Database client
│   │   └── prisma/
│   │       └── schema.prisma # Database schema
│   │
│   ├── web/              # Next.js 14 frontend
│   │   └── src/
│   │       ├── app/          # App Router pages
│   │       │   ├── page.tsx          # Dashboard
│   │       │   ├── prompts/          # Prompt mgmt
│   │       │   ├── outputs/          # Output viewer
│   │       │   ├── sources/          # Source ingestion
│   │       │   ├── emotions/         # Emotion viz
│   │       │   └── analysis/         # Analytics
│   │       ├── components/   # React components
│   │       └── lib/          # API client + utils
│   │
│   └── worker/           # Python FastAPI worker
│       ├── app/
│       │   ├── routers/      # HTTP endpoints
│       │   └── services/
│       │       ├── document_processor.py  # PDF/OCR
│       │       └── emotion_analyzer.py    # NLP
│       └── main.py
│
├── packages/
│   └── types/            # Shared TypeScript types
│
├── infra/
│   └── postgres/init.sql
│
├── docker-compose.yml
├── .env.example
└── turbo.json
```

## Quick Start

### Prerequisites

- Node.js ≥ 20
- Python ≥ 3.12
- Docker & Docker Compose

### 1. Clone & Setup

```bash
# Copy environment file
cp .env.example .env

# Install Node.js dependencies
npm install
```

### 2. Start Infrastructure

```bash
# Start PostgreSQL, Redis, MinIO
npm run docker:up

# Run database migrations
npm run db:migrate
```

### 3. Start Development Servers

```bash
# Start all services in parallel (web + api)
npm run dev
```

### 4. Start Python Worker

```bash
cd apps/worker

# Create virtual environment
python -m venv venv
venv\Scripts\activate   # Windows

# Install dependencies
pip install -r requirements.txt

# Download language models
python -m spacy download en_core_web_sm

# Start worker
uvicorn main:app --reload --port 8000
```

### 5. Access

| Service        | URL                              |
|---------------|----------------------------------|
| Web UI        | http://localhost:3000            |
| API Docs      | http://localhost:3001/api/docs   |
| MinIO Console | http://localhost:9001            |
| Prisma Studio | `npm run db:studio`              |

---

## Production Deployment

### Full Docker Compose

```bash
docker-compose up --build -d
```

### Cloud Deployment

| Component | Platform          |
|-----------|-------------------|
| Web       | Vercel / Netlify  |
| API       | Railway / Fly.io  |
| Worker    | Railway / Render  |
| DB        | Supabase / Neon   |
| Storage   | Cloudflare R2     |
| Redis     | Upstash           |

#### Vercel (Web)

```bash
cd apps/web
vercel --prod
```

#### Railway (API + Worker)

```bash
railway up
```

---

## API Overview

### Prompts
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/prompts` | List prompts |
| POST | `/api/v1/prompts` | Create prompt |
| POST | `/api/v1/prompts/:id/versions` | Add version |
| GET | `/api/v1/prompts/:id/compare?v1=&v2=` | Diff versions |

### Outputs
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/outputs` | Store output |
| POST | `/api/v1/outputs/:id/analyze-emotions` | Trigger emotion analysis |
| POST | `/api/v1/outputs/:id/images` | Attach image |

### Sources
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/sources/upload` | Upload PDF/image |
| POST | `/api/v1/sources/url` | Ingest URL |
| POST | `/api/v1/sources/text` | Ingest plain text |
| POST | `/api/v1/sources/:id/reprocess` | Re-run processing |

### Emotions
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/emotions/stats` | Distribution stats |
| GET | `/api/v1/emotions/aggregate` | Vector averages |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, Tailwind CSS, TanStack Query, Recharts |
| Backend API | NestJS, Prisma ORM, BullMQ |
| Processing | Python FastAPI, PyMuPDF, Tesseract, transformers |
| Database | PostgreSQL 16 |
| Queue | Redis + BullMQ |
| Storage | MinIO (local) / Cloudflare R2 (prod) |
| Monorepo | Turborepo |

## Emotion Labels

The system maps extracted emotions to the Plutchik (wheel of 8) model:
`joy · sadness · anger · fear · surprise · disgust · trust · anticipation`

Default model: `j-hartmann/emotion-english-distilroberta-base`
