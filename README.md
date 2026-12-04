# WEGHA Security Workbench

WEGHA is a browser-based cryptography workbench that combines a modern dark interface with a connected Node.js backend. It is designed for demonstrations, learning, and team presentations: classic ciphers, modern encryption, hashing, RSA/AES workflows, AI-assisted analysis, automated checks, and a simple team workspace are available from one dashboard.

## What is included

- **Classic ciphers:** Caesar, Vigenere, Affine, Rail Fence, Atbash, Playfair, Hill, and Double Transposition.
- **Modern cryptography:** AES-GCM, AES-CBC with HMAC, RSA-OAEP, and secure random key generation.
- **Hashing and MACs:** SHA-256, SHA-512, and HMAC-SHA256.
- **AI-assisted learning tools:** cipher classification, cryptanalysis, key-strength auditing, and an interactive tutor.
- **Live demonstrations:** operation history, algorithm details, visualizations, and a 24-case automated test suite.
- **Team Workspace:** seven English-named member profiles with supplied IDs and photos, plus local editing for role/contribution updates.
- **Motion system:** lightweight boot reveal, AI scanner, analytics telemetry, page choreography, responsive rail navigation, and reduced-motion support.
- **Connected backend:** the frontend calls the Node API for health, algorithms, crypto operations, hashes, analysis, tests, and key generation.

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

## Demo login

- Username: any non-empty name (for example, `Wegha User`)
- Password: `wegha`

This login is intentionally a local demonstration gate. It is **not production authentication**. Add real identity management, HTTPS, rate limiting, and server-side sessions before deploying the application publicly.

## Project structure

```text
server.js                 Node.js API and static-file server
package.json              Start and development scripts
CryptoVault_AI/
  login.html               WEGHA login screen
  index.html               Main WEGHA dashboard
  css/                     Theme and application styles
  js/                      Cipher engines, AI tools, shell, tests, and team UI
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

The backend keeps secrets out of the audit history and does not persist private keys. This project is suitable for a controlled demo or learning environment; perform a security review before production use.

## Verification

Useful checks after cloning:

```bash
node --check server.js
npm start
```

Then use **Automated Tests** inside the dashboard. The current client suite covers 24 lecture and standards-based vectors.

## Sharing with the team

1. Clone the repository.
2. Run `npm install` and `npm start`.
3. Open `http://localhost:8000`.
4. Use the demo password `wegha`.

The app works offline for its client-side cipher and AI tools after the server is running. Backend-connected features show their connection status in the sidebar.

## License

This repository is provided for the WEGHA project demonstration and educational use.
