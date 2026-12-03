import { isCount, isRecord, isUtcDate } from "../processing/validation.ts";

export type Slot = boolean | null;
export const slotNumber = (x: unknown): x is number => isCount(x) && x >= 1 && x <= 12;

export interface RegisteredMagazine {
  complete: boolean;
  positions: Slot[];
  productionOrders: (string | null)[];
  observedAt: string;
}

function readProductionOrders(value: unknown): (string | null)[] | null {
  if (value === undefined) return Array(12).fill(null);
  if (!Array.isArray(value) || value.length !== 12) return null;
  return value.every(order => order === null || (typeof order === "string" && order.trim().length > 0))
    ? value.map(order => typeof order === "string" ? order.trim() : null)
    : null;
}

export function readSlots(value: unknown): Slot[] | null {
  if (!Array.isArray(value) || value.length !== 12) return null;
  const positions = Array.from(value);
  return positions.every((slot: unknown) => slot === null || typeof slot === "boolean") ? positions : null;
}

export function readRegisteredMagazine(value: unknown): RegisteredMagazine | null {
  if (!isRecord(value) || typeof value.complete !== "boolean" || !isUtcDate(value.observedAt)) return null;
  const positions = readSlots(value.positions);
  const productionOrders = readProductionOrders(value.productionOrders);
  if (!positions || !productionOrders || (value.complete && positions.includes(null))) return null;
  return { complete: value.complete, positions, productionOrders, observedAt: value.observedAt };
}

/** GET /api/blocks: armazenamento 2 é Expedição. Ausência em lista parcial não confirma vaga livre. */
export function readRegisteredBlocks(value: unknown, observedAt: string): RegisteredMagazine | null {
  const rows = Array.isArray(value) ? value : isRecord(value) ? value.items : null;
  if (!Array.isArray(rows) || !isUtcDate(observedAt)) return null;
  const complete = isRecord(value) && value.complete === true;
  const occupied = new Set<number>();
  const productionOrders: (string | null)[] = Array(12).fill(null);
  for (const row of rows as unknown[]) {
    if (!isRecord(row)) return null;
    const storage = row.storageId ?? row.StorageId;
    if (!isCount(storage) || storage < 1 || (row.storageId != null && row.StorageId != null && row.storageId !== row.StorageId)) return null;
    if (storage === 2) {
      if (!slotNumber(row.position) || occupied.has(row.position)) return null;
      occupied.add(row.position);
      if (typeof row.productionOrder === "string" && row.productionOrder.trim()) {
        productionOrders[row.position - 1] = row.productionOrder.trim();
      }
    }
  }
  return { complete, positions: Array.from({ length: 12 }, (_, index) => occupied.has(index + 1) ? true : complete ? false : null),
    productionOrders, observedAt };
}

export function reconcileSlot(sensor: Slot, registered: Slot) {
  if (sensor === null || registered === null) return "unknown";
  return sensor === registered ? "matches" : "differs";
}
