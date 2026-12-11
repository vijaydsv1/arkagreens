import { useEffect, useState } from "react";
import { Mail, MailOpen, Trash2, Users } from "lucide-react";
import {
  deleteMessage,
  deleteSubscriber,
  fetchMessages,
  fetchSubscribers,
  setMessageRead,
  type InboxMessage,
  type Subscriber,
} from "@/lib/api";
import { cn } from "@/lib/utils";

type Tab = "messages" | "subscribers";

export function AdminInbox() {
  const [tab, setTab] = useState<Tab>("messages");
  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([fetchMessages(), fetchSubscribers()])
      .then(([m, s]) => {
        setMessages(m);
        setSubscribers(s);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load the inbox."))
      .finally(() => setLoading(false));
  }, []);

  async function toggleRead(m: InboxMessage) {
    const updated = await setMessageRead(m.id, !m.is_read);
    setMessages((prev) => prev.map((x) => (x.id === m.id ? updated : x)));
  }

  async function removeMessage(m: InboxMessage) {
    if (!confirm(`Delete the message from ${m.name}?`)) return;
    await deleteMessage(m.id);
    setMessages((prev) => prev.filter((x) => x.id !== m.id));
  }

  async function removeSubscriber(s: Subscriber) {
    if (!confirm(`Remove ${s.email} from the list?`)) return;
    await deleteSubscriber(s.id);
    setSubscribers((prev) => prev.filter((x) => x.id !== s.id));
  }

  function copyEmails() {
    navigator.clipboard?.writeText(subscribers.map((s) => s.email).join(", "));
  }

  const unread = messages.filter((m) => !m.is_read).length;

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-forest-950">Inbox</h1>
      <p className="mt-1 text-sm text-ink-500">
        Contact messages, subscription requests and newsletter sign-ups from the website.
      </p>

      <div className="mt-6 flex gap-2">
        {(
          [
            { key: "messages", label: `Messages${unread ? ` (${unread} new)` : ""}`, icon: Mail },
            { key: "subscribers", label: `Newsletter (${subscribers.length})`, icon: Users },
          ] as const
        ).map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              "flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition-colors",
              tab === key ? "bg-forest-900 text-cream" : "border border-forest-900/15 text-ink-700 hover:border-forest-900/40",
            )}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {loading && <p className="mt-6 text-ink-500">Loading...</p>}
      {error && <p className="mt-6 text-red-600">{error}</p>}

      {!loading && tab === "messages" && (
        <div className="mt-6 space-y-3">
          {messages.length === 0 && <p className="text-ink-500">No messages yet.</p>}
          {messages.map((m) => (
            <div
              key={m.id}
              className={cn(
                "rounded-2xl border bg-white p-5",
                m.is_read ? "border-forest-900/10" : "border-gold-500/50 shadow-sm",
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-base font-semibold text-forest-950">
                    {!m.is_read && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-gold-500" />}
                    {m.subject || "(no subject)"}
                  </p>
                  <p className="mt-1 text-xs text-ink-500">
                    {m.name} &middot; <a className="underline" href={`mailto:${m.email}`}>{m.email}</a> &middot;{" "}
                    {new Date(m.created_at).toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleRead(m)}
                    className="flex items-center gap-1.5 rounded-lg border border-forest-900/15 px-3 py-1.5 text-xs font-medium text-forest-900 hover:bg-forest-900/6"
                  >
                    <MailOpen className="h-3.5 w-3.5" /> {m.is_read ? "Mark unread" : "Mark read"}
                  </button>
                  <button
                    onClick={() => removeMessage(m)}
                    aria-label="Delete message"
                    className="rounded-lg border border-forest-900/15 p-2 text-ink-500 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-ink-700">{m.message}</p>
            </div>
          ))}
        </div>
      )}

      {!loading && tab === "subscribers" && (
        <div className="mt-6 rounded-2xl border border-forest-900/10 bg-white">
          <div className="flex items-center justify-between border-b border-forest-900/8 px-5 py-4">
            <p className="text-sm text-ink-500">{subscribers.length} subscribers</p>
            <button
              onClick={copyEmails}
              disabled={subscribers.length === 0}
              className="rounded-lg border border-forest-900/15 px-3 py-1.5 text-xs font-medium text-forest-900 hover:bg-forest-900/6 disabled:opacity-50"
            >
              Copy all emails
            </button>
          </div>
          {subscribers.length === 0 && <p className="p-5 text-ink-500">No subscribers yet.</p>}
          <ul className="divide-y divide-forest-900/8">
            {subscribers.map((s) => (
              <li key={s.id} className="flex items-center justify-between px-5 py-3 text-sm">
                <span className="text-forest-950">{s.email}</span>
                <span className="flex items-center gap-4 text-xs text-ink-500">
                  {new Date(s.created_at).toLocaleDateString("en-IN")}
                  <button onClick={() => removeSubscriber(s)} aria-label={`Remove ${s.email}`} className="hover:text-red-600">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
