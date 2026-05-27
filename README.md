# 🔍 Specification Discovery Engine (Diff-LLM)

Traditional unit testing validates code against human assumptions. This tool reverses the paradigm: it uses property-based differential fuzzing to mathematically expose the inherent ambiguity in human prompts.

By generating multiple AI implementations of a single prompt and blasting them with 10,000 generated inputs, this engine maps out the "latent space" of possible interpretations and groups them into logical **Ambiguity Classes**.

## 🧠 Core Methodology

This tool replaces hardcoded mathematical invariants (like those found in traditional fuzzers e.g., `nanoFuzz`) with **LLM Consensus Testing**.

1. **The Planner:** An LLM analyzes a natural language prompt and defines the mathematical bounds of the input space using `fast-check` arbitraries.
2. **The Generator:** A separate LLM acts as a multi-agent system, generating multiple distinct code implementations of the user's prompt.
3. **The Sandbox:** All generated code is statically validated via a TypeScript AST (Abstract Syntax Tree) and executed dynamically in an isolated `node:vm` V8 sandbox to prevent rogue loops or syntax crashes.
4. **Differential Fuzzing:** The engine blasts 10,000 inputs across all implementations simultaneously.
5. **Equivalence Grouping:** Instead of throwing standard assertions, the engine monitors where the AI implementations logically diverge and groups those specific inputs into "Ambiguity Classes".

## 🛠️ Installation & Setup

Ensure you are running Node.js (v18+) and have TypeScript installed globally or locally in your workspace.

**1. Clone and Install Dependencies**
\`\`\`bash
npm install

# Core dependencies: fast-check, typescript, ts-node, dotenv, cli-table3

\`\`\`

**2. Configure Environment Variables**
Create a `.env` file in the root directory to store your LLM API keys safely out of version control.
\`\`\`text
GEMINI_API_KEY=your_api_key_here
\`\`\`
_(Ensure your `.gitignore` includes `.env` and `node_modules/`)_

## 🚀 Usage Guide

The architecture is deliberately separated into a **Runner** (Data Generation) and a **Reporter** (Data Visualization) to support massive cloud runs without tying up UI rendering.

### Step 1: Run the Discovery Engine

Execute the main pipeline to generate implementations, sandbox them, and run the 10,000 differential tests.

\`\`\`bash
npx ts-node src/run.ts
\`\`\`
**Artifact Produced:** `specification_discovery_report.json` (A raw dataset of all consensus runs, divergences, and source code).

### Step 2: Generate the Dashboard

Convert the raw JSON dataset into a clean, interactive UI for analysis.

\`\`\`bash
npx ts-node src/report.ts
\`\`\`
**Artifact Produced:** `report.html`

### Step 3: View the Results

Open `report.html` in your web browser. If you are inside a headless DevContainer/Codespace:

- **Right-Click** `report.html` > **Download** to view locally.
- **Right-Click** `report.html` > **Show Preview** (Requires VS Code Live Preview extension).

## 📊 Dashboard Overview

The output dashboard dynamically generates side-by-side matrices comparing differing AI interpretations.

For example, if testing a `Rectangle Intersection` prompt, the engine will automatically flag inputs with negative dimensions, display the source code of the AIs that blindly did the math vs. the AIs that normalized the geometry, and provide a comprehensive table of all triggering inputs.
