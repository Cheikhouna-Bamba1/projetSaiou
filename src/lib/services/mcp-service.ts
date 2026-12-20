import { upsertAdminProduct } from "@/lib/services/admin-service";
import { getStore } from "@/lib/store/memory-store";
import type { Universe } from "@/lib/domain/types";

export interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

const MCP_TOOLS = [
  {
    name: "list_stock",
    description:
      "Consulte les produits et niveaux de stock par variante (sans aucune donnée financière, commande ni compte).",
    inputSchema: {
      type: "object",
      properties: {
        universe: { type: "string", enum: ["homme", "femme"] },
        lowStockOnly: { type: "boolean" },
      },
    },
  },
  {
    name: "create_product_draft",
    description:
      "Crée une fiche produit en brouillon (published=false) pour préparation catalogue, sans accès aux paiements ni comptes.",
    inputSchema: {
      type: "object",
      required: ["name", "universe", "priceFcfa"],
      properties: {
        name: { type: "string" },
        description: { type: "string" },
        universe: { type: "string", enum: ["homme", "femme"] },
        categorySlug: { type: "string" },
        priceFcfa: { type: "number" },
        color: { type: "string" },
        size: { type: "string" },
        stock: { type: "number" },
      },
    },
  },
] as const;

export function handleMcpRpc(reqBody: JsonRpcRequest) {
  const id = reqBody.id ?? null;

  if (reqBody.method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2025-03-26",
        capabilities: { tools: {} },
        serverInfo: { name: "dakar-dress-catalog-mcp", version: "0.1.0" },
      },
    };
  }

  if (reqBody.method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } };
  }

  if (reqBody.method === "tools/call") {
    const toolName = String(reqBody.params?.name ?? "");
    const args = (reqBody.params?.arguments ?? {}) as Record<string, unknown>;
    const store = getStore();

    if (toolName === "list_stock") {
      const universeFilter =
        args.universe === "homme" || args.universe === "femme" ? args.universe : undefined;
      const lowOnly = Boolean(args.lowStockOnly);
      const items = store.products
        .filter((p) => !universeFilter || p.universe === universeFilter)
        .map((p) => ({
          id: p.id,
          name: p.name,
          universe: p.universe,
          published: p.published,
          variants: p.variants
            .filter((v) => !lowOnly || v.stock <= store.settings.lowStockThreshold)
            .map((v) => ({ sku: v.sku, color: v.color, size: v.size, stock: v.stock })),
        }));

      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(items, null, 2) }],
        },
      };
    }

    if (toolName === "create_product_draft") {
      const universe: Universe = args.universe === "femme" ? "femme" : "homme";
      const draft = upsertAdminProduct({
        name: String(args.name ?? ""),
        description: String(args.description ?? "Brouillon préparé par agent IA"),
        universe,
        categorySlug:
          String(args.categorySlug ?? "") ||
          (universe === "femme" ? "robes-femme" : "boubous-homme"),
        priceFcfa: Number(args.priceFcfa ?? 25000),
        published: false,
        isNew: true,
        variants: [
          {
            color: String(args.color ?? "Standard"),
            size: String(args.size ?? "M"),
            stock: Math.max(0, Number(args.stock ?? 0)),
            sku: `DRAFT-${Date.now().toString().slice(-5)}`,
          },
        ],
      });

      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [
            {
              type: "text",
              text: JSON.stringify({ id: draft.id, slug: draft.slug, published: draft.published }),
            },
          ],
        },
      };
    }

    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Outil inconnu ou non autorisé : ${toolName}` },
    };
  }

  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Méthode non supportée : ${String(reqBody.method)}` },
  };
}
