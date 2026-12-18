[简体中文](./README.zh-CN.md) | **English**

# Human-AI Co-Creation Experiment Platform & Researcher Workbench

**Role**: Solo Product Architect & Agentic Full-Stack Builder (Master's Thesis Engineering Project)  
**Scale**: Supporting **~130 live empirical participants** across multi-condition LAN & single-machine experiments  
**Tech Stack**: Python 3.8+ (Multi-threaded HTTP Server), Vanilla JavaScript / HTML / CSS, SQLite (Versioned Schema), Multimodal LLM / Image-Gen / Embedding APIs, Base R (`stats`, `boot`, `nlme`)

---

## 1. System Architecture & Data Flow

To rigorously investigate how **generative AI ideation initiative** (`L0` reactive tool vs. `L2` proactive ideation partner) affects **creative homogenization** and human agency, I built a two-sided experimental web platform paired with an automated statistical inference pipeline.

```mermaid
flowchart LR
    subgraph Client["Participant Web Client (Browser)"]
        P1["Pre-Test Survey & Brief"] --> P2["Interactive Co-Creation Canvas (15-min Net Active Timer & Draft Recovery)"]
        P2 --> P3["Versioned Embedded Post-Test Survey"]
    end

    subgraph Server["Python Multi-Threaded Server & SQLite"]
        S1["Controlled Turn Engine (L0 vs. L2 Manipulation & API Adapter)"]
        S2["Versioned Session Store (Sessions, Turns, Surveys & Curation)"]
    end

    subgraph Console["Experimenter Workbench & Analytics Pipeline"]
        C1["Zero-Alpha-Spending Blind Progress & Manipulation Fidelity Monitor"]
        C2["Dual-Modal Embedding Engine (Text + Vision, K=50 Frozen Centroids)"]
        C3["R O'Brien-Fleming Group-Sequential & TOST Equivalence Pipeline"]
    end

    Client <-->|"HTTP / JSON + Local Draft Cache"| Server
    Server -->|"Read-Only (?mode=ro) Zip / SQLite Snapshot"| Console
```

---

## 2. Key Engineering & Methodological Highlights

1. **Controlled Experimental Manipulation & Latency-Fair Timing**
   - Engineered a turn-level interaction controller isolating `L0` (reactive execution upon user prompt) from `L2` (proactive ideation contribution) with explicit prompt rules, scene-constraint validation, and credential isolation so API keys never enter participant logs or payloads.
   - Implemented an **active creation timer (900s net budget)** that pauses during model inference latency, ensuring network/API variance never penalizes participant creative time, alongside browser-tab draft recovery and LAN entry-code isolation.

2. **Zero-Alpha-Spending Blind Researcher Workbench**
   - Built an experimenter dashboard supporting balanced random condition assignment, `TEST`-session isolation (auto-excluded from formal N counts and randomization balance), and read-only (`?mode=ro`) live snapshots that never lock active SQLite sessions.
   - Automated **blind pooled health checks**: tracking `L0`/`L2` completion against preset sequential milestones (`50% / 75% / 100%`), manipulation delivery fidelity (`0` unauthorized pushes in `L0`), pooled Cronbach's alpha with reverse-item handling, and straight-lining detection—all without unblinding treatment effects.

3. **Objective Dual-Modal Homogenization & Group-Sequential Pipeline**
   - Replaced purely subjective external judging with an **objective dual-modal embedding pipeline** (text semantic + visual image embeddings) comparing each participant artifact against **`K = 50` frozen neutral AI baseline centroids** and leave-one-out (`LOO`) pooled/group centroids, backed by incremental JSONL caching.
   - Integrated an automated **Python + R statistical pipeline** executing Lan-DeMets **O'Brien-Fleming group-sequential alpha-spending tests** (`Look 1 / 2 / 3`), 10,000-iteration permutation tests, Welch **TOST equivalence tests** for control variables, and a **20% blinded dual-coder audit generator** computing Cohen's kappa (`>= 0.70` quality gate).

---

## 3. Academic Integrity & IP Notice

> For academic integrity prior to thesis defense and peer-reviewed publication, experimental source code, exact prompt templates, survey instruments, and raw participant datasets are intentionally withheld from this public repository.
