import items from "@/data/items.json";
import { daysLeft, isOpen } from "@/lib/fallback";

export const runtime = "nodejs";

export async function GET() {
  const openItems = items
    .filter(isOpen)
    .map((item) => ({
      ...item,
      daysLeft: daysLeft(item.deadline),
    }))
    .sort((a, b) => String(a.deadline).localeCompare(String(b.deadline)));

  return Response.json({ items: openItems }, { status: 200 });
}
