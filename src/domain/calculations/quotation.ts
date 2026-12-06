/**
 * Pure deterministic integer-paise quotation calculator.
 * AI may only propose line items and quantities from configured catalog data;
 * all monetary totals, GST/tax, and discounts are computed exclusively here.
 */

export interface QuotationLineItemInput {
  label: string;
  kind: "PART" | "LABOR" | "SERVICE";
  catalogId?: string | null;
  quantity: number;
  unitPricePaise: number;
}

export interface ComputedQuotationLineItem extends QuotationLineItemInput {
  lineTotalPaise: number;
}

export interface ComputedQuotation {
  items: ComputedQuotationLineItem[];
  partsSubtotalPaise: number;
  laborSubtotalPaise: number;
  subtotalPaise: number;
  discountPaise: number;
  taxableAmountPaise: number;
  taxRateBps: number;
  taxPaise: number;
  grandTotalPaise: number;
}

/**
 * Compute deterministic quotation totals in integer paise.
 * @param items Line items with non-negative integer unit prices and positive integer quantities.
 * @param taxRateBps Tax rate in basis points (e.g. 1800 = 18% GST, 0 = no tax).
 * @param discountPaise Non-negative integer discount in paise (clamped to subtotal).
 */
export function calculateQuotationTotals(
  items: QuotationLineItemInput[],
  taxRateBps = 0,
  discountPaise = 0,
): ComputedQuotation {
  const safeTaxBps = Math.max(0, Math.min(5000, Math.round(taxRateBps)));
  const computedItems: ComputedQuotationLineItem[] = [];

  let partsSubtotalPaise = 0;
  let laborSubtotalPaise = 0;

  for (const item of items) {
    const qty = Math.max(1, Math.min(1000, Math.round(item.quantity)));
    const unit = Math.max(0, Math.round(item.unitPricePaise));
    const lineTotalPaise = qty * unit;

    if (item.kind === "PART") {
      partsSubtotalPaise += lineTotalPaise;
    } else {
      laborSubtotalPaise += lineTotalPaise;
    }

    computedItems.push({
      label: item.label,
      kind: item.kind,
      catalogId: item.catalogId ?? null,
      quantity: qty,
      unitPricePaise: unit,
      lineTotalPaise,
    });
  }

  const subtotalPaise = partsSubtotalPaise + laborSubtotalPaise;
  const clampedDiscount = Math.max(0, Math.min(subtotalPaise, Math.round(discountPaise)));
  const taxableAmountPaise = subtotalPaise - clampedDiscount;
  const taxPaise = Math.round((taxableAmountPaise * safeTaxBps) / 10000);
  const grandTotalPaise = taxableAmountPaise + taxPaise;

  return {
    items: computedItems,
    partsSubtotalPaise,
    laborSubtotalPaise,
    subtotalPaise,
    discountPaise: clampedDiscount,
    taxableAmountPaise,
    taxRateBps: safeTaxBps,
    taxPaise,
    grandTotalPaise,
  };
}
