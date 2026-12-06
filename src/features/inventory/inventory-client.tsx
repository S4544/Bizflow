"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  adjustStockAction,
  createProductAction,
  createSparePartAction,
} from "@/server/actions/multibusiness";
import { formatINR } from "@/domain/calculations/money";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field, FormMessage, Input, Select } from "@/components/ui/form";

interface InventoryClientProps {
  canWriteInventory: boolean;
  businessCategory: string;
  products: Array<{ id: string; sku: string; name: string }>;
}

export function InventoryQuickForms({
  canWriteInventory,
  businessCategory,
  products,
}: InventoryClientProps) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ error?: string | null; success?: string | null }>({});

  const [partForm, setPartForm] = useState({
    sku: "",
    name: "",
    compatibleModels: "",
    costPrice: "450",
    sellingPrice: "850",
    stockQty: "10",
    minStockQty: "2",
  });

  const [prodForm, setProdForm] = useState({
    sku: "",
    barcode: "",
    name: "",
    categoryName: "General",
    brand: "",
    unit: "PCS",
    hsnCode: "8517",
    taxRateBps: "1800",
    costPrice: "1000",
    retailPrice: "1450",
    initialStockQty: "15",
    reorderLevel: "3",
  });

  const [adjForm, setAdjForm] = useState({
    productId: products[0]?.id ?? "",
    qtyDelta: "5",
    notes: "Physical stock count restock",
  });

  if (!canWriteInventory) return null;

  return (
    <div className="mb-5 space-y-4">
      <FormMessage error={msg.error} success={msg.success} />

      <div className="grid gap-4 lg:grid-cols-3">
        {/* 1. Add Repair / Field Spare Part */}
        <Card>
          <CardTitle>
            Add Repair / Field Spare Part
            {businessCategory === "REPAIR" || businessCategory === "HOME_SERVICES" ? " (Primary)" : ""}
          </CardTitle>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              start(async () => {
                setMsg({});
                const res = await createSparePartAction(partForm);
                if (!res.ok) {
                  setMsg({ error: res.error });
                  return;
                }
                setPartForm({ ...partForm, sku: "", name: "", compatibleModels: "" });
                setMsg({ success: "Spare part added to inventory." });
                router.refresh();
              });
            }}
          >
            <div className="grid grid-cols-2 gap-2">
              <Field label="Part SKU *" htmlFor="inv-sp-sku">
                <Input
                  id="inv-sp-sku"
                  value={partForm.sku}
                  onChange={(e) => setPartForm({ ...partForm, sku: e.target.value.toUpperCase() })}
                  placeholder="OLED-IP14"
                  required
                />
              </Field>
              <Field label="Opening Qty" htmlFor="inv-sp-qty">
                <Input
                  id="inv-sp-qty"
                  type="number"
                  value={partForm.stockQty}
                  onChange={(e) => setPartForm({ ...partForm, stockQty: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Spare Part Name *" htmlFor="inv-sp-name">
              <Input
                id="inv-sp-name"
                value={partForm.name}
                onChange={(e) => setPartForm({ ...partForm, name: e.target.value })}
                placeholder="iPhone 14 OLED Display Assembly"
                required
              />
            </Field>
            <Field label="Compatible Models" htmlFor="inv-sp-mod">
              <Input
                id="inv-sp-mod"
                value={partForm.compatibleModels}
                onChange={(e) => setPartForm({ ...partForm, compatibleModels: e.target.value })}
                placeholder="iPhone 14 / A2882"
              />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Cost Price (₹)" htmlFor="inv-sp-cost">
                <Input
                  id="inv-sp-cost"
                  value={partForm.costPrice}
                  onChange={(e) => setPartForm({ ...partForm, costPrice: e.target.value })}
                />
              </Field>
              <Field label="Selling Price (₹)" htmlFor="inv-sp-sell">
                <Input
                  id="inv-sp-sell"
                  value={partForm.sellingPrice}
                  onChange={(e) => setPartForm({ ...partForm, sellingPrice: e.target.value })}
                />
              </Field>
            </div>
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? "Saving..." : "+ Add Spare Part"}
            </Button>
          </form>
        </Card>

        {/* 2. Add Retail / Catalog Product SKU */}
        <Card>
          <CardTitle>
            Add Retail / Catalog Product SKU
            {businessCategory === "RETAIL" || businessCategory === "SALON" ? " (Primary)" : ""}
          </CardTitle>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              start(async () => {
                setMsg({});
                const res = await createProductAction(prodForm);
                if (!res.ok) {
                  setMsg({ error: res.error });
                  return;
                }
                setProdForm({ ...prodForm, sku: "", barcode: "", name: "" });
                setMsg({ success: "Product SKU created with opening stock movement." });
                router.refresh();
              });
            }}
          >
            <div className="grid grid-cols-2 gap-2">
              <Field label="Product SKU *" htmlFor="inv-pr-sku">
                <Input
                  id="inv-pr-sku"
                  value={prodForm.sku}
                  onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value.toUpperCase() })}
                  placeholder="SKU-101"
                  required
                />
              </Field>
              <Field label="Opening Stock" htmlFor="inv-pr-qty">
                <Input
                  id="inv-pr-qty"
                  type="number"
                  value={prodForm.initialStockQty}
                  onChange={(e) => setProdForm({ ...prodForm, initialStockQty: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Product Name *" htmlFor="inv-pr-name">
              <Input
                id="inv-pr-name"
                value={prodForm.name}
                onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                placeholder="65W USB-C GaN Fast Charger"
                required
              />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Category" htmlFor="inv-pr-cat">
                <Input
                  id="inv-pr-cat"
                  value={prodForm.categoryName}
                  onChange={(e) => setProdForm({ ...prodForm, categoryName: e.target.value })}
                />
              </Field>
              <Field label="HSN Code" htmlFor="inv-pr-hsn">
                <Input
                  id="inv-pr-hsn"
                  value={prodForm.hsnCode}
                  onChange={(e) => setProdForm({ ...prodForm, hsnCode: e.target.value })}
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Purchase Cost (₹)" htmlFor="inv-pr-cost">
                <Input
                  id="inv-pr-cost"
                  value={prodForm.costPrice}
                  onChange={(e) => setProdForm({ ...prodForm, costPrice: e.target.value })}
                />
              </Field>
              <Field label="Selling Price (₹)" htmlFor="inv-pr-sell">
                <Input
                  id="inv-pr-sell"
                  value={prodForm.retailPrice}
                  onChange={(e) => setProdForm({ ...prodForm, retailPrice: e.target.value })}
                />
              </Field>
            </div>
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? "Saving..." : "+ Add Product SKU"}
            </Button>
          </form>
        </Card>

        {/* 3. Auditable Stock Adjustment */}
        <Card>
          <CardTitle>Auditable SKU Stock Adjustment</CardTitle>
          <p className="mb-3 text-xs text-[#6E6C65]">
            Record positive restocks or negative damage/shrinkage adjustments with an immutable movement ledger entry.
          </p>
          {products.length === 0 ? (
            <p className="rounded-lg border border-[#E6E4DD] bg-[#FAF8F5] p-3 text-xs text-[#6E6C65]">
              Add your first Product SKU in the center card to record stock movements, or manage spare parts consumption directly on Repair Work Orders.
            </p>
          ) : (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                start(async () => {
                  setMsg({});
                  const res = await adjustStockAction({
                    productId: adjForm.productId || products[0]?.id,
                    qtyDelta: Number(adjForm.qtyDelta),
                    notes: adjForm.notes,
                  });
                  if (!res.ok) {
                    setMsg({ error: res.error });
                    return;
                  }
                  setMsg({
                    success: `Stock adjusted. New balance: ${res.data?.balanceAfter ?? ""} units (${formatINR(res.data?.unitCostPaise ?? 0)} unit cost).`,
                  });
                  router.refresh();
                });
              }}
            >
              <Field label="Select Product SKU" htmlFor="inv-adj-prod">
                <Select
                  id="inv-adj-prod"
                  value={adjForm.productId || products[0]?.id || ""}
                  onChange={(e) => setAdjForm({ ...adjForm, productId: e.target.value })}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} · {p.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Quantity Delta (+ restock / - deduct)" htmlFor="inv-adj-delta">
                <Input
                  id="inv-adj-delta"
                  type="number"
                  value={adjForm.qtyDelta}
                  onChange={(e) => setAdjForm({ ...adjForm, qtyDelta: e.target.value })}
                />
              </Field>
              <Field label="Audit Reason *" htmlFor="inv-adj-notes">
                <Input
                  id="inv-adj-notes"
                  value={adjForm.notes}
                  onChange={(e) => setAdjForm({ ...adjForm, notes: e.target.value })}
                  placeholder="Physical stock verification"
                  required
                />
              </Field>
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? "Recording..." : "Record Stock Movement"}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
