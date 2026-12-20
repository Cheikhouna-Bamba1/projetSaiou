"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Universe, UtmParams } from "@/lib/domain/types";

export interface StoredCartItem {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  universe: Universe;
  color: string;
  size: string;
  priceFcfa: number;
  imageUrl: string;
  quantity: number;
}

export type CookieConsent = "unknown" | "accepted" | "declined";

interface StoreContextValue {
  cart: StoredCartItem[];
  favorites: string[];
  utm: UtmParams;
  cookieConsent: CookieConsent;
  cartCount: number;
  hydrated: boolean;
  addToCart: (item: Omit<StoredCartItem, "quantity">, quantity?: number) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  toggleFavorite: (productId: string) => void;
  isFavorite: (productId: string) => boolean;
  setCookieConsent: (choice: "accepted" | "declined") => void;
}

const CART_KEY = "dd_cart_v1";
const FAV_KEY = "dd_favorites_v1";
const UTM_KEY = "dd_utm_v1";
const CONSENT_KEY = "dd_cookie_consent_v1";

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<StoredCartItem[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [utm, setUtm] = useState<UtmParams>({});
  const [cookieConsent, setCookieConsentState] = useState<CookieConsent>("accepted");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const rawCart = localStorage.getItem(CART_KEY);
      if (rawCart) {
        const parsed = JSON.parse(rawCart);
        if (Array.isArray(parsed)) setCart(parsed);
      }
      const rawFav = localStorage.getItem(FAV_KEY);
      if (rawFav) {
        const parsedFav = JSON.parse(rawFav);
        if (Array.isArray(parsedFav)) setFavorites(parsedFav);
      }
      const savedConsent = localStorage.getItem(CONSENT_KEY);
      setCookieConsentState(
        savedConsent === "accepted" || savedConsent === "declined" ? savedConsent : "unknown",
      );

      const search = new URLSearchParams(window.location.search);
      const source = search.get("utm_source") ?? undefined;
      const medium = search.get("utm_medium") ?? undefined;
      const campaign = search.get("utm_campaign") ?? undefined;
      if (source || medium || campaign) {
        const nextUtm: UtmParams = { source, medium, campaign };
        sessionStorage.setItem(UTM_KEY, JSON.stringify(nextUtm));
        setUtm(nextUtm);
      } else {
        const rawUtm = sessionStorage.getItem(UTM_KEY);
        if (rawUtm) {
          setUtm(JSON.parse(rawUtm) as UtmParams);
        }
      }
    } catch {
      setCookieConsentState("unknown");
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites, hydrated]);

  const setCookieConsent = useCallback((choice: "accepted" | "declined") => {
    try {
      localStorage.setItem(CONSENT_KEY, choice);
    } catch {
      // ignore
    }
    setCookieConsentState(choice);
  }, []);

  const addToCart = useCallback(
    (item: Omit<StoredCartItem, "quantity">, quantity = 1) => {
      const qty = Math.max(1, Math.floor(quantity));
      setCart((prev) => {
        const existing = prev.find((c) => c.variantId === item.variantId);
        if (existing) {
          return prev.map((c) =>
            c.variantId === item.variantId ? { ...c, quantity: c.quantity + qty } : c,
          );
        }
        return [...prev, { ...item, quantity: qty }];
      });
    },
    [],
  );

  const updateQuantity = useCallback((variantId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((c) => c.variantId !== variantId));
      return;
    }
    setCart((prev) =>
      prev.map((c) => (c.variantId === variantId ? { ...c, quantity: Math.floor(quantity) } : c)),
    );
  }, []);

  const removeFromCart = useCallback((variantId: string) => {
    setCart((prev) => prev.filter((c) => c.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleFavorite = useCallback((productId: string) => {
    setFavorites((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
    );
  }, []);

  const isFavorite = useCallback(
    (productId: string) => favorites.includes(productId),
    [favorites],
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      cart,
      favorites,
      utm,
      cookieConsent,
      cartCount,
      hydrated,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      toggleFavorite,
      isFavorite,
      setCookieConsent,
    }),
    [
      cart,
      favorites,
      utm,
      cookieConsent,
      cartCount,
      hydrated,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      toggleFavorite,
      isFavorite,
      setCookieConsent,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStorefront() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStorefront doit être utilisé dans StoreProvider");
  }
  return ctx;
}
