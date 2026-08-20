# Concours — AI Fluency Capstone

A curated marketplace concept for exotic, electric, and performance cars, built as a capstone project for the Flyrank AI Internship. Browse a catalog of cars, filter by brand/category, save favorites, add to cart, and chat with an AI concierge ("Ask Concours AI") for recommendations.

> This is a school/demo project. It is not affiliated with any car manufacturer.

## Features

- Browse and search a curated car catalog with live photos (via Pexels)
- Filter by brand and category, view detailed spec sheets
- Wishlist and cart functionality
- AI chat concierge that answers questions about the collection (e.g. "SF90 vs Revuelto?")

## Tech Stack

- React 18 + Vite
- [lucide-react](https://lucide.dev/) for icons
- [Pexels API](https://www.pexels.com/api/) for car photography
- [Gemini API](https://ai.google.dev/) (`gemini-flash-lite-latest`) for the chat concierge

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment variables

Create a `.env` file in the project root:

```
VITE_PEXELS_API_KEY=your_pexels_key_here
GEMINI_API_KEY=your_gemini_key_here
```

- `VITE_PEXELS_API_KEY` — used client-side to fetch car photos. Get a free key at [pexels.com/api](https://www.pexels.com/api/).
- `GEMINI_API_KEY` — used **server-side only** (no `VITE_` prefix) to power the AI chat concierge, so it's never exposed to the browser. Get a free key at [aistudio.google.com](https://aistudio.google.com/).

### 3. Run the dev server

```bash
npm run dev
```

This starts Vite along with a local middleware that proxies chat requests to Gemini at `/api/chat`, keeping your API key on the server side.

## How the AI Chat Works

The chat concierge (`sendChat` in `Cars.jsx`) sends the conversation to `/api/chat`, which is handled by a Vite dev-server middleware (see `vite.config.js`). That middleware forwards the request to Gemini's `generateContent` endpoint using the `GEMINI_API_KEY` from your `.env` file, and returns the response back to the client.

**Note:** the `/api/chat` middleware only runs in `npm run dev` (local development). For a deployed version (e.g. on [Vercel](https://vercel.com)), the same logic is provided as a serverless function in `api/chat.js`, which Vercel auto-detects and deploys — no extra configuration needed beyond adding `GEMINI_API_KEY` in the project's environment variable settings.

## Project Structure

```
├── api/
│   └── chat.js        # Serverless function (for Vercel deployment) — proxies chat to Gemini
├── Cars.jsx            # Main app component (catalog, cart, wishlist, chat UI)
├── main.jsx             # React entry point
├── index.html
├── vite.config.js       # Vite config + local dev proxy middleware for /api/chat
└── .env                 # API keys (not committed — see .gitignore)
```

## Notes

- `.env` and `node_modules` are excluded from version control via `.gitignore`.
- Gemini's free tier has rate limits (requests per minute/day) — generous, but not unlimited.
