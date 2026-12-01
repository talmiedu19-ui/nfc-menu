"use client";

import { reorderItemsAction } from "@/lib/actions/items";
import { ItemRow } from "./ItemRow";
import { SortableList } from "./SortableList";

export interface ItemListRow {
  id: string;
  name: string;
  priceAgorot: number;
  imageUrl: string | null;
  isAvailable: boolean;
  isVisible: boolean;
  isFeatured: boolean;
}

export function ItemList({
  categoryId,
  rows,
}: {
  categoryId: string;
  rows: ItemListRow[];
}) {
  return (
    <SortableList
      rows={rows}
      onReorder={(ids) => reorderItemsAction(categoryId, ids)}
      renderRow={(r) => <ItemRow {...r} />}
    />
  );
}
