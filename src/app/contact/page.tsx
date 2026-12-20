"use client";

import { useState } from "react";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, email, subject, message }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) {
        setFeedback(json.error ?? "Impossible d'envoyer le message");
      } else {
        setFeedback("Message envoyé ! Notre équipe vous répondra rapidement.");
        setName("");
        setPhone("");
        setEmail("");
        setSubject("");
        setMessage("");
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Contactez Dakar Dress (#388)</h1>
        <p className="mt-1 text-sm text-stone-600">
          Une question sur une taille, une commande ou une livraison ? Écrivez-nous ci-dessous.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nom complet *"
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <input
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Téléphone / WhatsApp *"
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email (optionnel)"
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Sujet"
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <textarea
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Votre message *"
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />

        {feedback ? (
          <p className="rounded-lg bg-stone-100 p-3 text-xs font-medium text-stone-900">
            {feedback}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={sending}
          className="rounded-lg bg-orange-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:bg-stone-300"
        >
          {sending ? "Envoi..." : "Envoyer le message"}
        </button>
      </form>
    </div>
  );
}
