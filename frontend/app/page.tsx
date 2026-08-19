"use client";

import { useEffect, useState } from "react";
import { 
  ShieldCheck, 
  Layers, 
  Cpu, 
  CheckCircle2, 
  AlertTriangle, 
  FileText, 
  ArrowRight,
  Database,
  Sliders,
  Flame,
  Activity,
  Lock
} from "lucide-react";

interface HealthStatus {
  status: string;
  service: string;
  version: string;
  uptime_seconds: number;
  database_configured: boolean;
  gemini_configured: boolean;
  timestamp: string;
}

export default function Home() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [backendLoading, setBackendLoading] = useState(true);
  const [backendError, setBackendError] = useState(false);

  useEffect(() => {
    const checkBackendHealth = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";
        const res = await fetch(`${apiUrl}/health`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setHealth(data);
          setBackendError(false);
        } else {
          setBackendError(true);
        }
      } catch (err) {
        setBackendError(true);
      } finally {
        setBackendLoading(false);
      }
    };

    checkBackendHealth();
    const interval = setInterval(checkBackendHealth, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen flex flex-col justify-between">
      {/* Top Navigation */}
      <header className="border-b border-surface-border bg-surface/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-teal-400 to-teal-700 flex items-center justify-center shadow-teal-sm">
              <Layers className="w-5 h-5 text-background" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg text-ivory-100 tracking-tight">HackGrade</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-teal-950 border border-teal-500/30 text-teal-300 font-mono">
                  v0.1.0-M0
                </span>
              </div>
              <p className="text-xs text-ivory-500">AI-Assisted Hackathon PPT Triage</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs font-mono px-3 py-1.5 rounded-md bg-surface-card border border-surface-border">
              <span className={`w-2 h-2 rounded-full ${
                backendLoading ? "bg-amber-400 animate-pulse" : 
                backendError ? "bg-rose-500" : "bg-teal-400 animate-pulse"
              }`} />
              <span className="text-ivory-400">API:</span>
              <span className={backendError ? "text-rose-400" : "text-teal-300"}>
                {backendLoading ? "Connecting..." : backendError ? "Offline" : "Healthy"}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10 flex-1">
        {/* Hero Section */}
        <section className="text-center max-w-3xl mx-auto space-y-4 pt-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-950/60 border border-teal-400/20 text-teal-300 text-xs font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
            <span>Zero Automated Rejection Policy Active</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-ivory-100">
            Intelligent Triage for <br />
            <span className="bg-gradient-to-r from-teal-300 via-teal-400 to-ivory-300 bg-clip-text text-transparent">
              Hackathon Submissions
            </span>
          </h1>
          <p className="text-base sm:text-lg text-ivory-400 leading-relaxed">
            Pre-screens 100+ PDF pitch decks against rubric consensus, isolates buzzwords, 
            and routes submissions into transparent human review queues.
          </p>
        </section>

        {/* Triage Tier Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Tier A */}
          <div className="glass-panel glass-panel-hover rounded-xl p-6 relative overflow-hidden border-teal-500/20">
            <div className="absolute top-0 right-0 w-24 h-24 bg-teal-500/10 rounded-full blur-2xl -mr-6 -mt-6" />
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded bg-teal-950 text-teal-300 border border-teal-500/30">
                TIER A
              </span>
              <CheckCircle2 className="w-5 h-5 text-teal-400" />
            </div>
            <h3 className="text-lg font-bold text-ivory-100 mb-2">Shortlist Candidate</h3>
            <p className="text-sm text-ivory-400 mb-4">
              High rubric score with zero defect flags and low variance across evaluation passes.
            </p>
            <div className="text-xs text-teal-300/80 font-mono bg-teal-950/40 p-2.5 rounded border border-teal-900/50">
              Action: Fast spot-check confirmation
            </div>
          </div>

          {/* Tier B */}
          <div className="glass-panel glass-panel-hover rounded-xl p-6 relative overflow-hidden border-teal-500/20">
            <div className="absolute top-0 right-0 w-24 h-24 bg-teal-400/10 rounded-full blur-2xl -mr-6 -mt-6" />
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded bg-surface-card text-ivory-300 border border-surface-border">
                TIER B
              </span>
              <Sliders className="w-5 h-5 text-teal-300" />
            </div>
            <h3 className="text-lg font-bold text-ivory-100 mb-2">Council Review</h3>
            <p className="text-sm text-ivory-400 mb-4">
              Borderline scores, high inter-pass variance (&ge;4.5 stdev), or fast-reject queue candidates.
            </p>
            <div className="text-xs text-ivory-300/80 font-mono bg-surface-card p-2.5 rounded border border-surface-border">
              Action: Full manual review required
            </div>
          </div>

          {/* Tier C */}
          <div className="glass-panel glass-panel-hover rounded-xl p-6 relative overflow-hidden border-teal-500/20">
            <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/10 rounded-full blur-2xl -mr-6 -mt-6" />
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded bg-rose-950/60 text-rose-300 border border-rose-500/30">
                TIER C
              </span>
              <AlertTriangle className="w-5 h-5 text-rose-400" />
            </div>
            <h3 className="text-lg font-bold text-ivory-100 mb-2">Deterministic Defect</h3>
            <p className="text-sm text-ivory-400 mb-4">
              Missing mandatory slides, unreadable corrupt file, or empty submission.
            </p>
            <div className="text-xs text-rose-300/80 font-mono bg-rose-950/30 p-2.5 rounded border border-rose-900/50">
              Action: 5-second human sanity check
            </div>
          </div>
        </section>

        {/* System Architecture & Status Card */}
        <section className="glass-panel rounded-xl p-6 border-surface-border space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-border pb-4">
            <div>
              <h2 className="text-xl font-bold text-ivory-100 flex items-center gap-2">
                <Activity className="w-5 h-5 text-teal-400" />
                System Health & Core Invariants
              </h2>
              <p className="text-xs text-ivory-500 mt-0.5">
                Milestone M0 Scaffold Verification Status
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="px-2.5 py-1 rounded bg-teal-950 text-teal-300 border border-teal-500/30">
                Frontend: Ready
              </span>
              <span className={`px-2.5 py-1 rounded border ${
                backendError 
                  ? "bg-rose-950 text-rose-300 border-rose-500/30" 
                  : "bg-teal-950 text-teal-300 border-teal-500/30"
              }`}>
                Backend: {backendError ? "Offline" : "Online"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-surface-card/60 p-4 rounded-lg border border-surface-border">
              <div className="text-xs text-ivory-500 mb-1 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-teal-400" />
                Backend Service
              </div>
              <div className="text-sm font-semibold text-ivory-100">
                {health?.service || "FastAPI Orchestrator"}
              </div>
              <div className="text-xs text-teal-400 font-mono mt-1">
                Port 8000 &bull; {health?.uptime_seconds ? `Up ${health.uptime_seconds}s` : "Ready"}
              </div>
            </div>

            <div className="bg-surface-card/60 p-4 rounded-lg border border-surface-border">
              <div className="text-xs text-ivory-500 mb-1 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-teal-400" />
                Database Layer
              </div>
              <div className="text-sm font-semibold text-ivory-100">
                Supabase / Postgres
              </div>
              <div className="text-xs text-ivory-400 font-mono mt-1">
                {health?.database_configured ? "Credentials Loaded" : "Schema Configured"}
              </div>
            </div>

            <div className="bg-surface-card/60 p-4 rounded-lg border border-surface-border">
              <div className="text-xs text-ivory-500 mb-1 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-teal-400" />
                Vision Engine
              </div>
              <div className="text-sm font-semibold text-ivory-100">
                Gemini 2.5 Flash
              </div>
              <div className="text-xs text-teal-300 font-mono mt-1">
                3-Pass Consensus &bull; Temp 0.2
              </div>
            </div>

            <div className="bg-surface-card/60 p-4 rounded-lg border border-surface-border">
              <div className="text-xs text-ivory-500 mb-1 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-teal-400" />
                Hard Invariant
              </div>
              <div className="text-sm font-semibold text-ivory-100">
                No Auto Rejections
              </div>
              <div className="text-xs text-teal-300 font-mono mt-1">
                Human Confirmation Required
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-surface-border bg-surface/50 py-6 text-center text-xs text-ivory-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>HackGrade &bull; QuestIT Hackathon Evaluation Suite</span>
          <span className="font-mono text-teal-500/80">Teal & Ivory Theme &bull; Next.js App Router</span>
        </div>
      </footer>
    </div>
  );
}
