import type { ItemRow, PlatformSettings } from "~/types/db";
import { hoursBetween } from "./format";

export interface PriceBreakdown {
  rentalPrice: number;
  platformFee: number;
  serviceFee: number;
  deliveryFee: number;
  commuterFee: number;
  logisticsMargin: number;
  damageWaiverFee: number;
  deposit: number;
  total: number;
  ownerPayout: number;
}

export function computePrice(
  item: Pick<ItemRow, "hourly_price" | "daily_price" | "deposit_amount" | "item_value">,
  startTime: Date,
  endTime: Date,
  settings: PlatformSettings,
  opts: { distanceKm?: number; damageWaiver?: boolean } = {}
): PriceBreakdown {
  const hours = hoursBetween(startTime, endTime);
  const days = Math.floor(hours / 24);
  const remainingHours = hours - days * 24;

  const dayPrice = days * Number(item.daily_price);
  const hourPrice = remainingHours * Number(item.hourly_price);
  // For sub-day rentals, hourly only. Else day + leftover hours.
  const rentalPrice = days > 0 ? dayPrice + hourPrice : hourPrice;

  const platformFee = +(rentalPrice * (Number(settings.owner_commission_pct) / 100)).toFixed(2);
  const serviceFee = +(rentalPrice * (Number(settings.renter_service_pct) / 100)).toFixed(2);

  const dist = opts.distanceKm ?? 2;
  const baseDelivery = Number(settings.delivery_base_fee) + dist * Number(settings.delivery_per_km);
  // Round-trip handover (pickup + return) = 2× one-way
  const deliveryFee = +(baseDelivery * 2).toFixed(2);
  const logisticsMargin = +(deliveryFee * (Number(settings.logistics_margin_pct) / 100)).toFixed(2);
  const commuterFee = +(deliveryFee - logisticsMargin).toFixed(2);

  const damageWaiverFee = opts.damageWaiver
    ? +((rentalPrice * Number(settings.damage_waiver_pct)) / 100).toFixed(2)
    : 0;

  const deposit = Number(item.deposit_amount);

  const total = +(
    rentalPrice +
    serviceFee +
    deliveryFee +
    damageWaiverFee +
    deposit
  ).toFixed(2);

  const ownerPayout = +(rentalPrice - platformFee).toFixed(2);

  return {
    rentalPrice: +rentalPrice.toFixed(2),
    platformFee,
    serviceFee,
    deliveryFee,
    commuterFee,
    logisticsMargin,
    damageWaiverFee,
    deposit,
    total,
    ownerPayout,
  };
}
