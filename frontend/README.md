# 🟣 Coach — the frontend

Say hi to **Coach**: a calm, clean little chat app that talks to the FastAPI backend in [`/api`](../api) and helps you think things through. No bubbles, no clutter — just you, your thoughts, and one friendly indigo dot.

Built with [Next.js](https://nextjs.org) (App Router) and deployed on [Vercel](https://vercel.com).

## 🚀 Run it locally

You need two terminals: one for the backend, one for the frontend.

**Terminal 1 — the backend** (from the repo root):

```bash
uv sync                                   # first time only
cp .env.example .env                      # first time only, then add your API key
uv run uvicorn api.index:app --reload     # serves http://localhost:8000
```

**Terminal 2 — the frontend** (from this `frontend/` folder):

```bash
npm install      # first time only
npm run dev      # serves http://localhost:3000
```

Now open **http://localhost:3000** and say something. 🎉

> **Node version:** this app needs Node.js 20.9 or newer (the course uses 24). If `node --version` says otherwise, run `source ~/ai-eng/env.sh` first.

## 🔌 How it finds the backend

The browser always calls the same-origin path `/api/chat`, and something behind the scenes gets it to FastAPI:

| Where        | Who forwards `/api/*`                                        |
|--------------|--------------------------------------------------------------|
| Local dev    | The `rewrites()` proxy in [`next.config.ts`](next.config.ts) → `http://localhost:8000` |
| Vercel       | The routes in the root [`vercel.json`](../vercel.json) → the Python function |

That means **zero config** in the common case, and no CORS headaches. Two optional knobs if your setup is unusual:

| Variable              | When to set it                                                    |
|-----------------------|-------------------------------------------------------------------|
| `BACKEND_URL`         | Your local backend isn't on port 8000 (dev proxy target)          |
| `NEXT_PUBLIC_API_URL` | The backend lives on a different domain, so the browser should call it directly |

Put them in `frontend/.env.local` (it's gitignored).

## 🧭 What's in here

```text
app/
  layout.tsx        Page shell: font, title, metadata
  page.tsx          The single route — renders <Chat />
  chat.tsx          The whole chat experience (state, sending, errors)
  chat.module.css   Styles for the chat
  globals.css       Design tokens: colours, radius, column width
next.config.ts      Dev proxy to the FastAPI backend
```

## ✨ What it does

- **Starter prompts** so you never face a blank page
- **Markdown replies** — lists, bold and friends render properly
- **A message box that grows** as you type (Enter sends, Shift+Enter adds a line)
- **Friendly errors with a "Try again" button**, so a hiccup never eats your message
- **Keyboard and screen-reader friendly**, and it respects "reduce motion"

## 🤔 Good to know

The backend's `POST /api/chat` takes **one message at a time** and doesn't remember earlier ones. You'll see your whole conversation on screen, but Coach answers each message on its own. Teaching the backend to accept history would be a great next feature!

## 🚢 Deploy

Deploy from the **repo root** (not from this folder) so the backend ships too:

```bash
npx vercel          # preview
npx vercel --prod   # production
```

Then add `LLM_PROVIDER` and your API key in the Vercel dashboard under **Settings → Environment Variables**. Full details live in the [root README](../README.md).

## 🧹 Handy commands

```bash
npm run dev      # develop with hot reload
npm run lint     # check code style
npm run build    # production build (also type-checks)
```
