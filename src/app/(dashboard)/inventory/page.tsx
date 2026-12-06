import Link from "next/link";
import { getContext } from "@/server/context";
import { hasPermission } from "@/server/auth/permissions";
import { invoiceInventoryService } from "@/server/services/invoice-inventory.service";
import { formatINR } from "@/domain/calculations/money";
import { formatDateTime } from "@/lib/format";
import {
  BUSINESS_CATEGORIES,
  BUSINESS_CATEGORY_LABELS,
  type BusinessCategory,
} from "@/domain/models/constants";
import {
  Badge,
  Card,
  CardTitle,
  EmptyState,
  PageHeader,
  StatCard,
  Table,
  Td,
  Th,
} from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { InventoryQuickForms } from "@/features/inventory/inventory-client";
import { InventorySuggestionsAiPanel } from "@/features/ai/ai-panels";

type SP = Promise<{ q?: string; stockFilter?: string }>;

export default async function InventoryPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const ctx = await getContext();
  const data = await invoiceInventoryService.getInventoryOverview(ctx, {
    q: sp.q,
    stockFilter: sp.stockFilter,
  });

  const canWriteInventory = hasPermission(ctx.role, "inventory:write");
  const activeCat = ((BUSINESS_CATEGORIES as readonly string[]).includes(
    data.organization.businessCategory,
  )
    ? data.organization.businessCategory
    : "REPAIR") as BusinessCategory;

  return (
    <>
      <PageHeader
        title="Inventory, Spare Parts & Stock Ledger"
        subtitle={`Real-time SKU stock levels, spare parts valuation, and immutable stock movements for ${data.organization.name} (${BUSINESS_CATEGORY_LABELS[activeCat]})`}
        actions={
          <>
            <LinkButton href="/verticals/repair" variant="secondary">
              Repair Parts Bench
            </LinkButton>
            <LinkButton href="/verticals/retail">Retail POS &amp; Purchasing</LinkButton>
          </>
        }
      />

      {/* Inventory KPIs */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Total Tracked SKUs" value={data.summary.totalSkus} />
        <StatCard label="Repair Spare Parts" value={data.summary.sparePartsCount} />
        <StatCard label="Retail / Catalog SKUs" value={data.summary.retailProductsCount} />
        <StatCard
          label="Low-Stock Alerts"
          value={data.summary.lowStockCount}
          tone={data.summary.lowStockCount > 0 ? "warn" : "default"}
        />
        <StatCard
          label="Out-of-Stock SKUs"
          value={data.summary.outOfStockCount}
          tone={data.summary.outOfStockCount > 0 ? "bad" : "default"}
        />
        <StatCard
          label="Inventory Cost Value"
          value={formatINR(data.summary.totalStockCostValuePaise)}
          tone="good"
          hint={`${data.summary.suppliersCount} active suppliers`}
        />
      </div>

      {/* AI Inventory & Operational Suggestions (Read-Only) */}
      <InventorySuggestionsAiPanel />

      {/* Add Spare Part / Product SKU / Adjust Stock Forms */}
      <InventoryQuickForms
        canWriteInventory={canWriteInventory}
        businessCategory={activeCat}
        products={data.products.map((p) => ({ id: p.id, sku: p.sku, name: p.name }))}
      />

      {/* Search & Filter Bar */}
      <Card className="mb-4">
        <form className="grid gap-2.5 sm:grid-cols-3" role="search">
          <input
            name="q"
            defaultValue={sp.q ?? ""}
            placeholder="Search SKU code, part name, model compatibility, brand..."
            aria-label="Search inventory"
            className="min-h-10 rounded-md border border-[#CFCBC0] bg-white px-3 text-sm text-[#141413]"
          />
          <select
            name="stockFilter"
            defaultValue={sp.stockFilter ?? ""}
            aria-label="Filter by stock status"
            className="min-h-10 rounded-md border border-[#CFCBC0] bg-white px-3 text-sm text-[#141413]"
          >
            <option value="">All Stock Statuses</option>
            <option value="IN_STOCK">In Stock (Healthy)</option>
            <option value="LOW_STOCK">Low Stock (At/Below Reorder Level)</option>
            <option value="OUT_OF_STOCK">Out of Stock (0 On Hand)</option>
          </select>
          <div className="flex gap-2">
            <button
              type="submit"
              className="min-h-10 flex-1 cursor-pointer rounded-md bg-[#1B4332] px-4 text-sm font-semibold text-white hover:bg-[#143325]"
            >
              Filter Stock
            </button>
            {(sp.q || sp.stockFilter) && (
              <Link
                href="/inventory"
                className="inline-flex min-h-10 items-center rounded-md border border-[#CFCBC0] bg-white px-3 text-xs font-medium text-[#3D3C38] hover:bg-[#F3F1EC]"
              >
                Reset
              </Link>
            )}
          </div>
        </form>
      </Card>

      {/* Unified Stock Catalog Table */}
      <Card className="mb-5">
        <CardTitle>Unified Spare Parts &amp; Product Stock Catalog</CardTitle>
        {data.items.length === 0 ? (
          <EmptyState>
            No inventory items found. Use the forms above to add your first spare part or product SKU.
          </EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>SKU Code</Th>
                <Th>Type</Th>
                <Th>Item Name</Th>
                <Th>Category / Compatibility</Th>
                <Th>Unit Cost</Th>
                <Th>Selling Price</Th>
                <Th>On Hand</Th>
                <Th>Stock Value</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => (
                <tr key={`${item.kind}-${item.id}`} className="hover:bg-[#FAF8F5]">
                  <Td className="font-mono font-semibold text-[#1B4332]">{item.sku}</Td>
                  <Td>
                    <Badge tone={item.kind === "SPARE_PART" ? "blue" : "gray"}>
                      {item.kindLabel}
                    </Badge>
                  </Td>
                  <Td className="font-medium text-[#141413]">{item.name}</Td>
                  <Td className="text-xs text-[#6E6C65]">{item.categoryOrModels}</Td>
                  <Td className="font-mono tabular-nums">{formatINR(item.costPaise)}</Td>
                  <Td className="font-mono font-medium tabular-nums">
                    {formatINR(item.sellPaise)}
                  </Td>
                  <Td className="font-mono font-bold tabular-nums">
                    {item.qtyOnHand} {item.unit}
                  </Td>
                  <Td className="font-mono tabular-nums">{formatINR(item.stockValuePaise)}</Td>
                  <Td>
                    <Badge
                      tone={
                        item.status === "IN_STOCK"
                          ? "green"
                          : item.status === "LOW_STOCK"
                            ? "amber"
                            : "red"
                      }
                    >
                      {item.status.replace(/_/g, " ")}
                    </Badge>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      {/* Immutable Stock Movement Ledger */}
      <Card>
        <CardTitle>Recent Stock Movement Audit Ledger</CardTitle>
        {data.movements.length === 0 ? (
          <EmptyState>No inventory movements recorded yet.</EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Timestamp</Th>
                <Th>Product SKU</Th>
                <Th>Movement Type</Th>
                <Th>Qty Change</Th>
                <Th>Balance After</Th>
                <Th>Actor &amp; Notes</Th>
              </tr>
            </thead>
            <tbody>
              {data.movements.map((mv) => (
                <tr key={mv.id}>
                  <Td className="text-xs text-[#6E6C65]">{formatDateTime(mv.createdAt)}</Td>
                  <Td>
                    <span className="font-mono font-semibold text-[#1B4332]">
                      {mv.product.sku}
                    </span>{" "}
                    · {mv.product.name}
                  </Td>
                  <Td>
                    <Badge tone="gray">{mv.movementType}</Badge>
                  </Td>
                  <Td
                    className={`font-mono font-bold tabular-nums ${
                      mv.qtyDelta >= 0 ? "text-[#15803D]" : "text-[#991B1B]"
                    }`}
                  >
                    {mv.qtyDelta >= 0 ? `+${mv.qtyDelta}` : mv.qtyDelta}
                  </Td>
                  <Td className="font-mono font-semibold tabular-nums">{mv.balanceAfter}</Td>
                  <Td className="text-xs text-[#6E6C65]">
                    {mv.actor} {mv.notes ? `· ${mv.notes}` : ""}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
