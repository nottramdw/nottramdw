# Hi, I'm Nguyễn Hữu Ngọc Dương (`nottramdw`) 👋

**AI Systems & Full-Stack Engineer** · Hanoi, Vietnam · Control Engineering & Automation @ Hanoi University of Science and Technology (HUST)

I build production **multi-agent AI systems**, **real-time multimodal GPU pipelines**, **multi-tenant full-stack web platforms**, and **cross-platform native desktop utilities** (Rust, Tauri 2, Swift) with a strong focus on reliability, security guardrails, and automated verification.

[![LinkedIn](https://img.shields.io/badge/LinkedIn-nguyenhuungocduong-0A66C2?style=flat&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/nguyenhuungocduong/)
[![Email](https://img.shields.io/badge/Email-nguyenhuungocduonghd%40gmail.com-EA4335?style=flat&logo=gmail&logoColor=white)](mailto:nguyenhuungocduonghd@gmail.com)

---

## What I Build

- **Multi-Agent & MCP Systems:** Unified multi-provider agent harnesses (Claude, Grok, OpenRouter), Model Context Protocol (MCP) servers & OAuth PKCE clients, rule-based permission policy engines, git worktree isolation, spend/cost guardrails, human-in-the-loop (HITL) approvals, and automated eval harnesses.
- **Real-Time Multimodal AI & Edge/Embedded:** End-to-end live AI pipelines (WebSocket ingest → LLM Q&A → CPU ONNX TTS → CUDA GPU lip-sync → broadcast stage), computer vision (`InsightFace`, OpenCV YuNet/SFace), biomedical PPG signal processing, and ONNX ML inference.
- **Full-Stack & Multi-Tenant SaaS:** Next.js / React / TypeScript frontends, NestJS / Bun + Hono / FastAPI / Laravel backends, and hardened PostgreSQL architectures (`FORCE ROW LEVEL SECURITY`, `FOR UPDATE SKIP LOCKED` job queues, `pg_cron`, transactional SQL, HMAC webhooks).
- **Cross-Platform Native Tooling:** Standalone Rust + Tauri 2 apps, native Win32 (Rust) & macOS AppKit (Swift) launchers, and Node.js Single Executable Application (SEA) binary packagers with strict Clippy & CI gates.

---

## Featured Open-Source Projects

| Project | Stack | What It Does | Releases / Artifacts |
|---|---|---|---|
| **[betaMultiAgent (`bma`)](https://github.com/nottramdw/betaMultiAgent)** | TypeScript, Node.js, Rust (Ed. 2024), Vitest | Multi-agent coding CLI supporting Claude & Grok with multi-role workflows (`lead`/`executor`/`reviewer`), isolated git worktrees, permission policy engine, cost caps, cross-ecosystem plugin manifests, and a `#![forbid(unsafe_code)]` Rust Node-SEA packager. | `v0.1.0` (macOS arm64 & Windows x64 standalone binaries + `SHA256SUMS`) |
| **[betaClean](https://github.com/nottramdw/betaClean)** | Rust (Ed. 2024), Tauri 2, React 19, TypeScript, ClamAV | 100% offline cross-platform disk cleaner, APFS/hardlink-aware deduplicator, bundled ClamAV malware scanner with recoverable quarantine, and RAM/CPU process monitor. | `v0.3.0` (macOS `.dmg`, Windows `.exe` / `.msi`) |
| **[BetaZalo](https://github.com/nottramdw/BetaZalo)** | Rust (Win32), Swift (AppKit) | Native multi-account Zalo PC desktop launcher (built on open-source MultiZ lineage) isolating user data directories on Windows & macOS without patching or injecting into target binaries. | Dual native builds + macOS CI |

---

## Selected Production & Research Systems *(Private / Anonymized)*

- **Real-Time AI Livestream Digital Human Platform:** Live comment ingestion (WebSockets) → LLM product Q&A with policy guards → shared CPU ONNX TTS service → real-time CUDA GPU lip-sync → OBS broadcast stage, orchestrated via a multi-shop runtime control plane, Next.js web UI, and Electron desktop app (315 pytest test files).
- **Autonomous E-Commerce Operations AI Agent:** Multi-model vision & reasoning agent (TypeScript, Hono, PostgreSQL lease queue, OpenRouter) automating market research, product clustering, SEO listing generation, and HITL-approved marketplace publishing (786 unit tests, Playwright visual regression, golden SEO evals).
- **AI Avatar Studio & Chroma-Key Video Compositor:** Next.js + NestJS + PostgreSQL `SKIP LOCKED` worker pipeline integrating TTS, HeyGen MCP OAuth PKCE automation, and a 20-layer FFmpeg chroma-key 9:16 compositor packaged for both Docker Compose and standalone Windows desktop.
- **Multi-Tenant E-Commerce SaaS Ecosystem:** 5-layer architecture (Next.js 16 storefronts & admin, Bun/Hono BFF, Laravel/Aimeos, PostgreSQL 16 `FORCE ROW LEVEL SECURITY` on 77 tables, Caddy DevOps CLI & backup/restore runbooks).
- **Omnichannel Order & Supply Chain Platform (`TitanShop` — HUST Thesis):** React 19 + Supabase PostgreSQL RLS, `security definer` atomic stock transactions, HMAC-SHA256 signed channel webhooks, `pg_cron` sync, SQL business tests, Playwright E2E, and concurrency/idempotency benchmarks.
- **AI + IoT Medical Screening Kiosk (`Health Recognition System v4.0` — Team Project):** Contributed ONNX serving migration for MIMIC-III 6-disease screening models, NEWS2 clinical triage, PPG biomedical signal processing & backtests, passive/blink liveness security, ESP32 INA219 telemetry, Tauri/React kiosk UI, and 3D booth CAD.

---

## Core Tech Stack

- **AI, Agents & ML:** Claude API, OpenAI Vision, xAI Grok API, Gemini API, OpenRouter, Model Context Protocol (MCP), PyTorch / CUDA, ONNX Runtime, InsightFace, OpenCV, Scikit-learn, XGBoost
- **Languages:** TypeScript, Python, Rust, SQL / PLpgSQL, JavaScript, Swift, PHP, C#
- **Frontend & Desktop:** Next.js, React, Tailwind CSS, shadcn/ui, Vite, Tauri 2, Electron
- **Backend & Data:** Node.js, Bun / Hono, NestJS, FastAPI, Laravel, PostgreSQL (RLS, `pg_cron`, pgTAP), Supabase, Prisma, Redis, MySQL, GraphQL
- **Infra, Media & Verification:** Docker, Linux / Caddy, GCP, GitHub Actions CI/CD, FFmpeg, Playwright, Vitest, pytest, Testcontainers

---

## Connect

- **LinkedIn:** [linkedin.com/in/nguyenhuungocduong](https://www.linkedin.com/in/nguyenhuungocduong/)
- **Email:** [nguyenhuungocduonghd@gmail.com](mailto:nguyenhuungocduonghd@gmail.com)
