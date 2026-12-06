# WEGHA Security Workbench

WEGHA is a browser-based cryptography workbench that combines a modern dark interface with a connected Node.js backend. It is designed for demonstrations, learning, and team presentations: classic ciphers, modern encryption, hashing, RSA/AES workflows, hybrid AI-assisted analysis (local statistics + a live server-side LLM), automated checks, and a simple team workspace are available from one dashboard.

## What is included

- **Classic ciphers:** Caesar, Vigenere, Affine, Rail Fence, Atbash, Playfair, Hill, and Double Transposition.
- **Modern cryptography:** AES-GCM, AES-CBC with HMAC, RSA-OAEP, and secure random key generation.
- **Hashing and MACs:** SHA-256, SHA-512, and HMAC-SHA256.
- **Hybrid AI learning tools:** local statistical cipher classification and auto-cracking, key-strength auditing, plus a live tutor and deep-analysis endpoint streamed from a server-side provider (Gemini, OpenAI, OpenRouter, Groq, or Ollama). The API key never reaches the browser.
- **Live demonstrations:** operation history, algorithm details, visualizations, and a 24-case automated test suite.
- **Team Workspace:** seven English-named member profiles with supplied IDs and photos, plus local editing for role/contribution updates.
- **Motion system:** lightweight boot reveal, AI scanner, analytics telemetry, page choreography, responsive rail navigation, and reduced-motion support.
- **Connected backend:** the UI checks backend health and streams AI requests through the Node API. The same API also exposes algorithms, server-side crypto/hash operations, analysis, tests, and key generation for scripts and future wiring; the current labs still compute locally so they work offline.

## Quick start

Requirements: Node.js 18 or newer.

```bash
npm install
npm start
```

Open [http://localhost:8000](http://localhost:8000) in your browser.

For development with automatic server reload:

```bash
npm run dev
```

### Enable live AI (optional)

The app works offline with the built-in course engine. For live LLM answers:

1. Copy `.env.example` to `.env`.
2. Set `AI_PROVIDER` and `AI_API_KEY` (for example a free Gemini key).
3. Restart `npm start`.

The AI panel shows `LIVE` when the backend can reach the provider and `OFFLINE` when it falls back to the course knowledge base. `.env.example` documents model, timeout, and rate-limit overrides. Supported providers:

| `AI_PROVIDER` | Default model | Key variable |
| --- | --- | --- |
| `gemini` | `gemini-3.5-flash-lite` | `AI_API_KEY` or `GEMINI_API_KEY` |
| `openai` | `gpt-4o-mini` | `AI_API_KEY` or `OPENAI_API_KEY` |
| `openrouter` | `openai/gpt-4o-mini` | `AI_API_KEY` or `OPENROUTER_API_KEY` |
| `groq` | `llama-3.3-70b-versatile` | `AI_API_KEY` or `GROQ_API_KEY` |
| `ollama` | `llama3.2` | none (local `http://127.0.0.1:11434/v1`) |

## Demo login

- Username: any non-empty name (for example, `Wegha User`)
- Password: `wegha`

This login is intentionally a local demonstration gate. It is **not production authentication**. Add real identity management, HTTPS, rate limiting, and server-side sessions before deploying the application publicly.

## Project structure

```text
server.js                 Node.js API, AI routes, and static-file server
lib/ai.js                 Server-side AI provider bridge (Gemini + OpenAI-compatible)
.env.example              AI/provider configuration template
package.json              Start and development scripts
CryptoVault_AI/
  login.html               WEGHA login screen
  index.html               Main WEGHA dashboard
  css/                     Theme and application styles
  js/                      Cipher engines, AI client, shell, tests, and team UI
```

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/v1/health` | Backend health check |
| GET | `/api/v1/algorithms` | Available algorithm catalog |
| GET | `/api/v1/history` | Sanitized operation history |
| POST | `/api/v1/crypto` | Encrypt/decrypt classic or modern data |
| POST | `/api/v1/hash` | Hash or MAC text |
| POST | `/api/v1/analyze` | Analyze input with the AI engine |
| POST | `/api/v1/tests/run` | Run backend verification checks |
| POST | `/api/v1/keys/generate` | Generate demo keys |
| GET | `/api/v1/ai/status` | Report whether a live AI provider is configured |
| POST | `/api/v1/ai/chat` | Tutor chat; `stream: true` returns Server-Sent Events |
| POST | `/api/v1/ai/analyze` | Statistical features + LLM deep analysis for a ciphertext |

The backend keeps secrets out of the audit history and does not persist private keys. AI keys stay in the server environment (`.env`) and are never sent to the browser; AI routes are rate-limited per IP and the app ships with a strict Content-Security-Policy. This project is still a controlled demo: the sign-in gate is client-side and there is no real user authentication. Add identity management, HTTPS, and server-side sessions before production use.

## Verification

Useful checks after cloning:

```bash
node --check server.js
node --check lib/ai.js
npm start
```

Then use **Automated Tests** inside the dashboard. The current client suite covers 24 lecture and standards-based vectors. Backend checks are available at `POST /api/v1/tests/run` (AES tamper/wrong-key rejection, Vigenère key validation, SHA behaviour, and classic round trips).

For the AI path, open **AI Cryptanalyst Lab**: the status strip should read `LIVE` when a provider key is configured, and `Deep AI Analysis` should stream a reasoned second opinion. With no key, the same controls fall back to the local engine and the built-in course tutor.

## Project presentation

An interactive 27-slide deck for the project discussion lives in `presentation/` and is published at:

**https://iabai-2005.github.io/wegha-security-workbench/presentation/**

- Open `presentation/index.html` directly in a browser, or run `npm start` and visit `http://localhost:8000/presentation/`.
- Keep the repository layout intact: the deck loads member photos from `CryptoVault_AI/assets/team/`.
- Controls: `←` / `→` navigate, `O` opens the slide grid, `N` opens Arabic speaker notes, `F` toggles fullscreen, `?` lists every shortcut.
- The content is in English; the speaker notes are in Arabic so each member can present their own two slides.
- The old `CryptoVault_AI/presentation.html` link redirects to the clean URL.

## Sharing with the team

1. Clone the repository.
2. Run `npm install` and `npm start`.
3. Open `http://localhost:8000`.
4. Use the demo password `wegha`.

The app works offline for its client-side cipher and AI tools after the server is running. Backend-connected features show their connection status in the sidebar.

## License

This repository is provided for the WEGHA project demonstration and educational use.
