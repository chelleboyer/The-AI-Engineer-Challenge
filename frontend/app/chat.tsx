"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import Markdown from "react-markdown";
import styles from "./chat.module.css";

/**
 * Base URL of the FastAPI backend.
 *
 * Left empty by default so requests go to the same origin (`/api/chat`):
 * - locally, `next.config.ts` proxies `/api/*` to http://localhost:8000
 * - on Vercel, `vercel.json` routes `/api/*` to the Python function
 *
 * Set NEXT_PUBLIC_API_URL only if the backend lives on a different domain.
 */
const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

/** Conversation starters shown before the first message. */
const STARTERS = [
  "I'm nervous about something coming up",
  "Help me get unstuck on a goal",
  "I need a quick pep talk",
  "Help me wind down after a long day",
];

/** Tallest the message box may grow before it scrolls internally. */
const MAX_INPUT_HEIGHT_PX = 200;

type Message = {
  id: string;
  role: "user" | "coach";
  content: string;
};

/** A failed send, kept so the user can retry without retyping. */
type SendError = {
  detail: string;
  /** The user's text that did not get a reply. */
  text: string;
};

/**
 * Ask the backend for a reply to one message.
 * Throws an Error whose message is safe to show to the user.
 */
async function requestReply(text: string, signal: AbortSignal): Promise<string> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text }),
      signal,
    });
  } catch (error) {
    // Let a deliberate cancel (New chat) pass through untouched.
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new Error(
      "Couldn't reach the coach. Check that the backend is running, then try again.",
    );
  }

  // The backend returns JSON for both success ({reply}) and errors ({detail}).
  // A proxy failure may return HTML or nothing, so parse defensively.
  const data: unknown = await response.json().catch(() => null);
  const field = (key: string) =>
    data && typeof data === "object" && key in data
      ? (data as Record<string, unknown>)[key]
      : undefined;

  if (!response.ok) {
    const detail = field("detail");
    throw new Error(
      typeof detail === "string"
        ? detail
        : `Something went wrong (error ${response.status}). Please try again.`,
    );
  }

  const reply = field("reply");
  if (typeof reply !== "string" || reply.trim() === "") {
    throw new Error("The coach sent back an empty reply. Please try again.");
  }
  return reply;
}

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<SendError | null>(null);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  /** Lets "New chat" cancel a reply that is still on its way. */
  const requestRef = useRef<AbortController | null>(null);

  // Keep the newest message (or the thinking indicator / error) in view.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, pending, error]);

  // Grow the message box with its contents, up to a cap.
  useEffect(() => {
    const box = inputRef.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${Math.min(box.scrollHeight, MAX_INPUT_HEIGHT_PX)}px`;
  }, [input]);

  // Cancel any in-flight request if the component goes away.
  useEffect(() => () => requestRef.current?.abort(), []);

  /**
   * Send `text` to the coach.
   * `isRetry` skips adding the user's message again, since it is already shown.
   */
  async function send(text: string, isRetry = false) {
    const trimmed = text.trim();
    if (!trimmed || pending) return;

    if (!isRetry) {
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "user", content: trimmed },
      ]);
      setInput("");
    }
    setError(null);
    setPending(true);

    const controller = new AbortController();
    requestRef.current = controller;

    try {
      const reply = await requestReply(trimmed, controller.signal);
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "coach", content: reply },
      ]);
    } catch (caught) {
      // A cancelled request means the user started a new chat: stay quiet.
      if (controller.signal.aborted) return;
      setError({
        detail:
          caught instanceof Error ? caught.message : "Something went wrong.",
        text: trimmed,
      });
    } finally {
      // Only the latest request may clear the pending state.
      if (requestRef.current === controller) {
        requestRef.current = null;
        setPending(false);
        inputRef.current?.focus();
      }
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(input);
  }

  /** Enter sends; Shift+Enter adds a new line. */
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // `isComposing` is true while an IME is mid-word; Enter must not send then.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send(input);
    }
  }

  function startNewChat() {
    requestRef.current?.abort();
    requestRef.current = null;
    setMessages([]);
    setError(null);
    setPending(false);
    setInput("");
    inputRef.current?.focus();
  }

  const isEmpty = messages.length === 0;
  const canSend = input.trim() !== "" && !pending;

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <h1 className={styles.brand}>
            <span className={styles.dot} aria-hidden="true" />
            Coach
          </h1>
          <button
            type="button"
            className={styles.newChat}
            onClick={startNewChat}
            disabled={isEmpty && !pending}
          >
            New chat
          </button>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.column}>
          {isEmpty ? (
            <section className={styles.welcome}>
              <h2 className={styles.welcomeTitle}>What&rsquo;s on your mind?</h2>
              <p className={styles.welcomeText}>
                I&rsquo;m here to help you think things through, one step at a
                time. Start with whatever feels most pressing.
              </p>
              <ul className={styles.starters}>
                {STARTERS.map((starter) => (
                  <li key={starter}>
                    <button
                      type="button"
                      className={styles.starter}
                      onClick={() => void send(starter)}
                    >
                      {starter}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            // role="log" makes screen readers announce new messages as they arrive.
            <ol className={styles.thread} role="log" aria-label="Conversation">
              {messages.map((message) => (
                <li key={message.id} className={styles.message}>
                  <div className={styles.author}>
                    {message.role === "coach" && (
                      <span className={styles.dot} aria-hidden="true" />
                    )}
                    {message.role === "coach" ? "Coach" : "You"}
                  </div>
                  {message.role === "coach" ? (
                    // Coach replies are often Markdown (lists, bold, etc.).
                    <div className={styles.prose}>
                      <Markdown>{message.content}</Markdown>
                    </div>
                  ) : (
                    <p className={styles.userText}>{message.content}</p>
                  )}
                </li>
              ))}

              {pending && (
                <li className={styles.message}>
                  <div className={styles.author}>
                    <span className={styles.dot} aria-hidden="true" />
                    Coach
                  </div>
                  <div className={styles.thinking}>
                    <span className={styles.srOnly}>Coach is thinking</span>
                    <span aria-hidden="true" />
                    <span aria-hidden="true" />
                    <span aria-hidden="true" />
                  </div>
                </li>
              )}
            </ol>
          )}

          {error && (
            <div className={styles.error} role="alert">
              <p className={styles.errorText}>{error.detail}</p>
              <button
                type="button"
                className={styles.retry}
                onClick={() => void send(error.text, true)}
              >
                Try again
              </button>
            </div>
          )}

          <div ref={endRef} />
        </div>
      </main>

      <footer className={styles.footer}>
        <form className={styles.composer} onSubmit={handleSubmit}>
          <label htmlFor="message" className={styles.srOnly}>
            Message Coach
          </label>
          <textarea
            id="message"
            ref={inputRef}
            className={styles.input}
            rows={1}
            placeholder="Message Coach..."
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
          />
          <button
            type="submit"
            className={styles.send}
            disabled={!canSend}
            aria-label="Send message"
          >
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
              <path
                d="M10 16V4m0 0L5 9m5-5 5 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </form>
        <p className={styles.hint}>
          Enter to send, Shift+Enter for a new line. Each message is answered
          on its own.
        </p>
      </footer>
    </div>
  );
}
