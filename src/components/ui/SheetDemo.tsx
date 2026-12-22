"use client";

import { useState } from "react";
import { Button } from "./Button";
import { Chip } from "./Chip";
import { Sheet } from "./Sheet";

// Démonstration du panneau bas pour la page /design.
const SIZES = ["S", "M", "L", "XL", "XXL"];

export function SheetDemo() {
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState("M");
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Filtrer
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Filtres">
        <p className="mb-2 text-sm">Taille</p>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((s) => (
            <Chip key={s} selected={s === size} onClick={() => setSize(s)}>
              {s}
            </Chip>
          ))}
        </div>
        <Button className="mt-6 w-full" onClick={() => setOpen(false)}>
          Voir les résultats
        </Button>
      </Sheet>
    </>
  );
}
