"use server";

import { revalidatePath } from "next/cache";
import { run } from "./helpers";
import { partnerService } from "../services/partner.service";

export async function createPartnerAction(raw: unknown) {
  return run(async (ctx) => {
    const p = await partnerService.createPartner(ctx, raw);
    revalidatePath("/partners");
    revalidatePath("/command-centre");
    return { id: p.id };
  }, "settings:manage");
}

export async function recordPartnerTransactionAction(raw: unknown) {
  return run(async (ctx) => {
    const tx = await partnerService.recordPartnerTransaction(ctx, raw);
    revalidatePath("/partners");
    revalidatePath("/command-centre");
    return { id: tx.id, reference: tx.reference };
  }, "money:settle_cash");
}
