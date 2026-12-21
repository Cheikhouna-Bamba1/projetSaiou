"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Icon } from "./Icon";

// Panneau bas (filtres, panier) sur <dialog> natif : showModal() rend le reste
// de la page inerte (focus piégé) ; toute fermeture native déclenche onClose.
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // « close » couvre Échap, le retour Android et <form method="dialog">.
      onClose={onClose}
      onClick={(e) => {
        // Clic sur le fond (hors contenu) : fermeture.
        if (e.target === e.currentTarget) onClose();
      }}
      className="text-ink backdrop:bg-ink/50 mt-auto mb-0 max-h-[85dvh] w-full max-w-none flex-col bg-white p-0 open:flex md:mx-auto md:mb-auto md:max-w-lg"
    >
      <div className="border-line flex items-center justify-between border-b px-4 py-2">
        <h2 id={titleId} className="text-lg font-medium">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="hover:bg-surface inline-flex size-11 items-center justify-center"
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="min-h-0 overflow-y-auto p-4">{children}</div>
    </dialog>
  );
}
