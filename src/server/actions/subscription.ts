"use server";

import { revalidatePath } from "next/cache";
import { run } from "./helpers";
import { subscriptionService } from "../services/subscription.service";
import { createRazorpaySubscriptionOrder } from "../adapters/razorpay.adapter";
import type { BillingInterval, SubscriptionPlanCode } from "@/domain/calculations/subscription";

export async function changeSubscriptionPlanAction(raw: unknown) {
  return run(async (ctx) => {
    const state = await subscriptionService.changePlan(ctx, raw);
    revalidatePath("/", "layout");
    return { planCode: state.planCode, status: state.status };
  }, "settings:manage");
}

export async function cancelSubscriptionAction(immediate = false) {
  return run(async (ctx) => {
    const state = await subscriptionService.cancelSubscription(ctx, immediate);
    revalidatePath("/", "layout");
    return { status: state.status, cancelAtPeriodEnd: state.cancelAtPeriodEnd };
  }, "settings:manage");
}

export async function renewSubscriptionAction() {
  return run(async (ctx) => {
    const state = await subscriptionService.renewOrReactivateSubscription(ctx);
    revalidatePath("/", "layout");
    return { status: state.status };
  }, "settings:manage");
}

export async function createRazorpayOrderAction(
  planCode: SubscriptionPlanCode,
  interval: BillingInterval,
) {
  return run(async (ctx) => {
    return createRazorpaySubscriptionOrder({
      organizationId: ctx.organizationId,
      planCode,
      interval,
    });
  }, "settings:manage");
}
