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
