# HackGrade — AI-Assisted Hackathon PPT Triage System

HackGrade pre-screens 100+ hackathon PDF pitch decks using multimodal LLM consensus scoring (Gemini 2.5 Flash), isolates buzzwords, and routes submissions into transparent human review queues (Tier A, Tier B, Tier C).

> **Core Policy:** Zero Automated Rejections. Every decision terminates in human council confirmation.

---

## Quick Start (Windows)

Simply double-click `run.bat` or run:
```cmd
run.bat
```

This will:
1. Verify Python and Node/npm installations.
2. Initialize `.env` if missing.
3. Install backend & frontend packages.
4. Launch the **FastAPI Backend** (`http://localhost:8000`) and **Next.js Frontend** (`http://localhost:3000`).

---

## Documentation

All project documentation has been organized in the [`docs/`](file:///c:/Users/Sanjog/Downloads/Genesis_PPT/docs) directory:

- [docs/PRD.md](file:///c:/Users/Sanjog/Downloads/Genesis_PPT/docs/PRD.md) — Product Requirements Document & Problem Statement
- [docs/ARCHITECTURE.md](file:///c:/Users/Sanjog/Downloads/Genesis_PPT/docs/ARCHITECTURE.md) — System Architecture, Scoring Data Flow, and Schema
- [docs/TECH_STACK.md](file:///c:/Users/Sanjog/Downloads/Genesis_PPT/docs/TECH_STACK.md) — Technology Stack Choices & Explicit Rejections
- [docs/MILESTONES.md](file:///c:/Users/Sanjog/Downloads/Genesis_PPT/docs/MILESTONES.md) — Goal Queue & Exit Criteria
- [docs/AGENTS.md](file:///c:/Users/Sanjog/Downloads/Genesis_PPT/docs/AGENTS.md) — AI Agent Execution Rules & Core Invariants

---

## Project Structure

```
Genesis_PPT/
├── docs/                        # Project documentation (PRD, Architecture, Milestones)
├── backend/                     # FastAPI service & evaluation pipeline
│   ├── main.py                  # API entrypoint & /health route
│   ├── config.py                # Environment configuration
│   ├── database.py              # Supabase database client helper
│   ├── requirements.txt         # Python dependencies
│   └── tests/                   # Automated tests
├── frontend/                    # Next.js 14 App Router (Teal & Ivory theme)
│   ├── app/                     # Layout, globals.css, dashboard pages
│   ├── lib/                     # Client helpers
│   └── package.json             # NPM dependencies
├── supabase/                    # Database migrations & schemas
│   └── migrations/              # SQL DDL files
├── run.bat                      # Windows one-click launcher
├── .env.example                 # Environment variables template
└── .gitignore                   # Multi-stack git ignore rules
```
