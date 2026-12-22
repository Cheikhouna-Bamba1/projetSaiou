// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Footer } from "@/components/layout/Footer";
import { countLabel, Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { Price } from "@/components/ui/Price";
import { Sheet } from "@/components/ui/Sheet";

vi.mock("next/navigation", () => ({ usePathname: () => "/femme/robes" }));

// jsdom n'implémente pas <dialog>.showModal() : on simule l'état « open ».
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  });
});
afterEach(cleanup);

describe("Header", () => {
  it("UI-1 mène aux univers Homme et Femme, sur mobile comme sur grand écran", () => {
    render(<Header />);
    for (const name of ["Homme", "Femme"]) {
      const links = screen.getAllByRole("link", { name });
      expect(links).toHaveLength(2);
      for (const l of links)
        expect(l.getAttribute("href")).toBe(`/${name.toLowerCase()}`);
    }
  });

  it("UI-2 donne un nom accessible aux icônes et plafonne le compteur à 99+", () => {
    render(<Header cartCount={120} favoritesCount={1} />);
    expect(screen.getByRole("link", { name: "Rechercher" })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Panier (120 articles)" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Favoris (1 article)" }),
    ).toBeTruthy();
    expect(screen.getByText("99+")).toBeTruthy();
    expect(countLabel(99)).toBe("99");
    expect(countLabel(100)).toBe("99+");
  });
});

describe("MobileNav", () => {
  it("UI-3 marque l'onglet de la page courante", () => {
    render(<MobileNav />);
    expect(
      screen.getByRole("link", { name: "Femme" }).getAttribute("aria-current"),
    ).toBe("page");
    expect(
      screen
        .getByRole("link", { name: "Accueil" })
        .getAttribute("aria-current"),
    ).toBeNull();
  });
});

describe("Price", () => {
  it("UI-4 affiche le prix FCFA, le prix barré et la remise arrondie", () => {
    const { container } = render(<Price price={18500} compareAt={24000} />);
    expect(container.textContent).toContain("18\u00a0500\u00a0FCFA");
    expect(container.querySelector("del")?.textContent).toContain(
      "24\u00a0000\u00a0FCFA",
    );
    expect(container.textContent).toContain("-23\u00a0%");
  });

  it("UI-5 n'affiche ni prix barré ni badge sans remise", () => {
    const { container } = render(<Price price={18500} compareAt={null} />);
    expect(container.querySelector("del")).toBeNull();
    expect(container.textContent).not.toContain("%");
  });
});

describe("Sheet", () => {
  it("UI-6 s'ouvre en modal, signale toute fermeture native (close) et le bouton Fermer", () => {
    const onClose = vi.fn();
    render(
      <Sheet open onClose={onClose} title="Filtres">
        contenu
      </Sheet>,
    );
    const dialog = screen.getByRole("dialog", { hidden: true });
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
    expect(dialog.getAttribute("aria-labelledby")).toBe(
      screen.getByRole("heading", { name: "Filtres", hidden: true }).id,
    );
    fireEvent(dialog, new Event("close"));
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(
      screen.getByRole("button", { name: "Fermer", hidden: true }),
    );
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("UI-10 se referme quand open repasse à false", () => {
    const { rerender } = render(
      <Sheet open onClose={() => {}} title="Panier">
        contenu
      </Sheet>,
    );
    const dialog = screen.getByRole("dialog", {
      hidden: true,
    }) as HTMLDialogElement;
    expect(dialog.hasAttribute("open")).toBe(true);
    rerender(
      <Sheet open={false} onClose={() => {}} title="Panier">
        contenu
      </Sheet>,
    );
    expect(dialog.hasAttribute("open")).toBe(false);
  });
});

describe("Formulaires et boutons", () => {
  it("UI-7 relie le libellé et l'erreur au champ", () => {
    render(<Input label="Téléphone" error="Numéro incomplet" />);
    const input = screen.getByLabelText("Téléphone");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const describedBy = input.getAttribute("aria-describedby");
    expect(
      describedBy && document.getElementById(describedBy)?.textContent,
    ).toBe("Numéro incomplet");
  });

  it("UI-8 boutons : type button par défaut, filtre annoncé par aria-pressed", () => {
    render(
      <>
        <Button>Ajouter</Button>
        <Chip selected>M</Chip>
      </>,
    );
    expect(
      screen.getByRole("button", { name: "Ajouter" }).getAttribute("type"),
    ).toBe("button");
    expect(
      screen.getByRole("button", { name: "M", pressed: true }),
    ).toBeTruthy();
  });

  it("UI-9 le pied de page mène au suivi de commande", () => {
    render(<Footer />);
    expect(
      screen
        .getByRole("link", { name: "Suivre une commande" })
        .getAttribute("href"),
    ).toBe("/suivi");
  });
});
