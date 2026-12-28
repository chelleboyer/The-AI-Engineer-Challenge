import type { NextConfig } from "next";

/**
 * Where the FastAPI backend lives during local development.
 * Start it from the repo root with: `uv run uvicorn api.index:app --reload`
 */
const LOCAL_BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,

  /**
   * Keep static assets at the classic `/_next/static/*` path.
   *
   * On Vercel, Next.js otherwise emits them under `/_next/static/immutable/*`.
   * This repo deploys through the `builds` + `routes` setup in the root
   * `vercel.json` (Next.js app in a subfolder next to a Python function), and
   * that setup does not serve the immutable path: every CSS/JS file 404s and
   * the page renders unstyled and non-interactive.
   */
  supportsImmutableAssets: false,

  /**
   * In development, forward `/api/*` to the local FastAPI server so the
   * browser can always call the same-origin path `/api/chat`.
   *
   * In production on Vercel, `vercel.json` at the repo root already routes
   * `/api/*` to the Python function, so no rewrite is needed there.
   */
  async rewrites() {
    if (process.env.NODE_ENV !== "development") return [];
    return [
      {
        source: "/api/:path*",
        destination: `${LOCAL_BACKEND_URL}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
