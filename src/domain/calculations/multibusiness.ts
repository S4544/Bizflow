/**
 * Pure domain calculation services for all 6 BizFlow business verticals.
 * All monetary figures are stored and computed in integer paise (1 INR = 100 paise).
 * Tax and commission rates are expressed in integer basis points (100 bps = 1.00%, 1800 bps = 18.00%).
 */

/** Computes integer tax or commission from basis points (e.g. 1800 bps = 18%). */
export function applyBpsPaise(amountPaise: number, rateBps: number): number {
  if (amountPaise <= 0 || rateBps <= 0) return 0;
  return Math.round((amountPaise * rateBps) / 10_000);
}

// ============================================================================
// 1 & 2. REPAIR & HOME SERVICES CALCULATIONS
// ============================================================================

export function calculateSparePartConsumptionPaise(
  quantity: number,
  unitCostPaise: number,
  unitPricePaise: number,
) {
  const qty = Math.max(0, Math.trunc(quantity));
  const totalCostPaise = qty * Math.max(0, Math.trunc(unitCostPaise));
  const totalPricePaise = qty * Math.max(0, Math.trunc(unitPricePaise));
  return {
    quantity: qty,
    totalCostPaise,
    totalPricePaise,
    marginPaise: totalPricePaise - totalCostPaise,
  };
}

// ============================================================================
// 3. SALONS & BEAUTY STUDIOS CALCULATIONS
// ============================================================================

export function calculateAppointmentBillPaise(
  services: Array<{ pricePaise: number; discountPaise?: number }>,
  billDiscountPaise = 0,
  taxRateBps = 1800,
) {
  let subtotalPaise = 0;
  let lineDiscountsPaise = 0;
  for (const s of services) {
    const price = Math.max(0, Math.trunc(s.pricePaise));
    const disc = Math.min(price, Math.max(0, Math.trunc(s.discountPaise ?? 0)));
    subtotalPaise += price;
    lineDiscountsPaise += disc;
  }
  const extraDiscount = Math.max(0, Math.trunc(billDiscountPaise));
  const discountPaise = Math.min(subtotalPaise, lineDiscountsPaise + extraDiscount);
  const taxablePaise = Math.max(0, subtotalPaise - discountPaise);
  const taxPaise = applyBpsPaise(taxablePaise, taxRateBps);
  const totalPaise = taxablePaise + taxPaise;

  return {
    subtotalPaise,
    discountPaise,
    taxablePaise,
    taxPaise,
    totalPaise,
  };
}

export function calculateStylistCommissionPaise(
  netServiceAmountPaise: number,
  commissionMode: "PERCENTAGE" | "FLAT" | string,
  commissionRateBps: number,
  flatCommissionPaise = 0,
): number {
  const net = Math.max(0, Math.trunc(netServiceAmountPaise));
  if (net === 0) return 0;
  if (commissionMode === "FLAT") {
    return Math.min(net, Math.max(0, Math.trunc(flatCommissionPaise)));
  }
  return applyBpsPaise(net, Math.max(0, Math.trunc(commissionRateBps)));
}

// ============================================================================
// 4. COACHING & TRAINING INSTITUTES CALCULATIONS
// ============================================================================

export interface GeneratedInstallment {
  installmentNo: number;
  dueDate: Date;
  amountPaise: number;
}

/**
 * Splits net fee into N integer-paise installments whose sum is guaranteed
 * to equal netFeePaise exactly (any remainder paise is placed on the last tranche).
 */
export function generateFeeInstallmentSchedulePaise(
  totalFeePaise: number,
  discountPaise: number,
  installmentCount: number,
  firstDueDate: Date = new Date(),
  intervalDays = 30,
): {
  totalFeePaise: number;
  discountPaise: number;
  netFeePaise: number;
  installments: GeneratedInstallment[];
} {
  const total = Math.max(0, Math.trunc(totalFeePaise));
  const discount = Math.min(total, Math.max(0, Math.trunc(discountPaise)));
  const netFeePaise = total - discount;
  const count = Math.max(1, Math.min(24, Math.trunc(installmentCount)));

  const baseTranche = Math.floor(netFeePaise / count);
  const remainder = netFeePaise - baseTranche * count;

  const installments: GeneratedInstallment[] = [];
  for (let i = 0; i < count; i++) {
    const dueDate = new Date(firstDueDate.getTime() + i * intervalDays * 86_400_000);
    const amountPaise = i === count - 1 ? baseTranche + remainder : baseTranche;
    installments.push({
      installmentNo: i + 1,
      dueDate,
      amountPaise,
    });
  }

  return {
    totalFeePaise: total,
    discountPaise: discount,
    netFeePaise,
    installments,
  };
}

export function calculateAttendanceSummary(records: Array<{ status: string }>) {
  const total = records.length;
  if (total === 0) {
    return { total: 0, presentCount: 0, absentCount: 0, percentage: 100 };
  }
  const presentCount = records.filter(
    (r) => r.status === "PRESENT" || r.status === "LATE",
  ).length;
  const absentCount = records.filter((r) => r.status === "ABSENT").length;
  const percentage = Math.round((presentCount / total) * 100);
  return { total, presentCount, absentCount, percentage };
}

export function calculateExamGrade(
  marksObtained: number,
  maxMarks: number,
  passMarks: number,
  isAbsent = false,
): { passed: boolean; percentage: number; grade: string } {
  if (isAbsent || maxMarks <= 0) {
    return { passed: false, percentage: 0, grade: "AB" };
  }
  const clamped = Math.max(0, Math.min(maxMarks, marksObtained));
  const percentage = Math.round((clamped / maxMarks) * 100);
  const passed = clamped >= passMarks;
  const grade = !passed
    ? "F"
    : percentage >= 90
      ? "A+"
      : percentage >= 80
        ? "A"
        : percentage >= 70
          ? "B+"
          : percentage >= 60
            ? "B"
            : "C";
  return { passed, percentage, grade };
}

// ============================================================================
// 5. RETAIL & WHOLESALE SHOPS CALCULATIONS
// ============================================================================

export function computeStockAfterMovement(
  currentQty: number,
  qtyDelta: number,
  allowNegative = false,
): number {
  const next = Math.trunc(currentQty) + Math.trunc(qtyDelta);
  if (!allowNegative && next < 0) {
    throw new Error(`Insufficient stock: current quantity is ${currentQty}, cannot deduct ${Math.abs(qtyDelta)}.`);
  }
  return next;
}

export interface RetailLineCalcInput {
  quantity: number;
  unitPricePaise: number;
  unitCostPaise: number;
  discountPaise?: number;
  taxRateBps?: number;
}

export function calculateRetailInvoiceSummaryPaise(items: RetailLineCalcInput[]) {
  let subtotalPaise = 0;
  let discountPaise = 0;
  let taxPaise = 0;
  let totalPaise = 0;
  let cogsPaise = 0;

  const lines = items.map((item) => {
    const qty = Math.max(1, Math.trunc(item.quantity));
    const unitPrice = Math.max(0, Math.trunc(item.unitPricePaise));
    const unitCost = Math.max(0, Math.trunc(item.unitCostPaise));
    const grossPaise = qty * unitPrice;
    const lineCogsPaise = qty * unitCost;
    const lineDiscountPaise = Math.min(grossPaise, Math.max(0, Math.trunc(item.discountPaise ?? 0)));
    const taxablePaise = grossPaise - lineDiscountPaise;
    const rateBps = Math.max(0, Math.trunc(item.taxRateBps ?? 1800));
    const lineTaxPaise = applyBpsPaise(taxablePaise, rateBps);
    const lineTotalPaise = taxablePaise + lineTaxPaise;

    subtotalPaise += grossPaise;
    discountPaise += lineDiscountPaise;
    taxPaise += lineTaxPaise;
    totalPaise += lineTotalPaise;
    cogsPaise += lineCogsPaise;

    return {
      quantity: qty,
      unitPricePaise: unitPrice,
      unitCostPaise: unitCost,
      discountPaise: lineDiscountPaise,
      taxRateBps: rateBps,
      taxPaise: lineTaxPaise,
      lineTotalPaise,
      lineCogsPaise,
    };
  });

  const netRevenueExTaxPaise = subtotalPaise - discountPaise;
  const grossProfitPaise = netRevenueExTaxPaise - cogsPaise;

  return {
    lines,
    subtotalPaise,
    discountPaise,
    taxPaise,
    totalPaise,
    cogsPaise,
    grossProfitPaise,
  };
}

// ============================================================================
// 6. AGENCIES & STUDIOS CALCULATIONS
// ============================================================================

export function calculateTimeEntryAmountsPaise(
  durationMins: number,
  hourlyCostPaise: number,
  hourlyBillPaise: number,
  isBillable: boolean,
) {
  const mins = Math.max(0, Math.trunc(durationMins));
  const laborCostPaise = Math.round((mins * Math.max(0, Math.trunc(hourlyCostPaise))) / 60);
  const billableValuePaise = isBillable
    ? Math.round((mins * Math.max(0, Math.trunc(hourlyBillPaise))) / 60)
    : 0;
  return {
    durationMins: mins,
    laborCostPaise,
    billableValuePaise,
  };
}

export function calculateProjectProfitabilityPaise(params: {
  budgetPaise: number;
  invoicedPaise: number;
  collectedPaise: number;
  timeEntries: Array<{
    durationMins: number;
    hourlyCostPaise: number;
    hourlyBillPaise: number;
    isBillable: boolean;
  }>;
  expenses: Array<{ amountPaise: number; isBillable: boolean }>;
}) {
  let laborCostPaise = 0;
  let billableTimeValuePaise = 0;
  let totalMins = 0;
  let billableMins = 0;

  for (const t of params.timeEntries) {
    const c = calculateTimeEntryAmountsPaise(
      t.durationMins,
      t.hourlyCostPaise,
      t.hourlyBillPaise,
      t.isBillable,
    );
    laborCostPaise += c.laborCostPaise;
    billableTimeValuePaise += c.billableValuePaise;
    totalMins += c.durationMins;
    if (t.isBillable) billableMins += c.durationMins;
  }

  const directExpensePaise = params.expenses.reduce(
    (s, e) => s + Math.max(0, Math.trunc(e.amountPaise)),
    0,
  );
  const totalCostPaise = laborCostPaise + directExpensePaise;
  const recognizedRevenuePaise = Math.max(params.invoicedPaise, params.collectedPaise);
  const netProfitPaise = recognizedRevenuePaise - totalCostPaise;
  const budgetBurnPct =
    params.budgetPaise > 0
      ? Math.round(((billableTimeValuePaise + directExpensePaise) / params.budgetPaise) * 100)
      : 0;

  return {
    totalMins,
    billableMins,
    laborCostPaise,
    billableTimeValuePaise,
    directExpensePaise,
    totalCostPaise,
    netProfitPaise,
    budgetBurnPct,
  };
}
