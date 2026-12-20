"use client";

import { useEffect, useState } from "react";

export function DealCountdown({ endsAt }: { endsAt: string }) {
  const [label, setLabel] = useState("");

  useEffect(() => {
    const compute = () => {
      const diff = new Date(endsAt).getTime() - Date.now();
      if (diff <= 0) {
        setLabel("Offre terminée");
        return;
      }
      const days = Math.floor(diff / (24 * 60 * 60 * 1000));
      const hours = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
      const mins = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
      setLabel(`${days}j ${hours}h ${mins}m`);
    };
    compute();
    const timer = setInterval(compute, 30_000);
    return () => clearInterval(timer);
  }, [endsAt]);

  if (!label) return null;

  return (
    <span className="rounded-full bg-orange-900 px-2.5 py-0.5 text-[11px] font-semibold text-white">
      Fin dans {label}
    </span>
  );
}
