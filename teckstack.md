techstack.md — Recommended Technology Stack
High-Level Strategy

Split system into:

Interactive Application Layer

Async Processing Engine

Persistent Storage

Frontend

Framework: Next.js (Recommended)

Why:

SSR / routing / performance

Ideal for dashboards & workspaces

UI:

Tailwind CSS

Component library (shadcn / Radix / MUI optional)

Backend (Core App)

Option A — Rapid Development

Supabase (PostgreSQL + Auth + Storage)

Benefits:

✔ Minimal infra setup
✔ Built-in storage & policies
✔ Realtime capabilities

Option B — Custom Backend

Node.js (Express / NestJS)

PostgreSQL

Use if:

✔ Complex business logic needed
✔ Multi-service orchestration required

Processing Engine (Critical)

Language: Python

Why:

✔ Strong OCR ecosystem
✔ Excellent PDF tooling
✔ ML / NLP libraries

Libraries:

PyMuPDF / pdfplumber → PDF extraction

Tesseract / PaddleOCR → OCR

spaCy / transformers → NLP / emotion

Langdetect / fastText → language detection

Queue / Async Jobs

Recommended:

Redis + BullMQ / RQ / Celery
OR

Supabase Edge Functions / background jobs

Storage

Structured Data: PostgreSQL

Assets / Images / Files:

S3 / Cloudflare R2 / Supabase Storage

Avoid binary storage inside DB.

Emotion Analysis Approaches

Start simple:

✔ LLM-based classification prompts
Later:

✔ Fine-tuned transformer models

Deployment

Vercel / Netlify → Frontend

Railway / Fly.io / Render → Backend

Containerized Python workers