"use client";

import { reorderCategoriesAction } from "@/lib/actions/categories";
import { CategoryRow } from "./CategoryRow";
import { SortableList } from "./SortableList";

export interface CategoryListRow {
  id: string;
  name: string;
  description: string | null;
  isVisible: boolean;
  itemCount: number;
}

export function CategoryList({ rows }: { rows: CategoryListRow[] }) {
  return (
    <SortableList
      rows={rows}
      onReorder={reorderCategoriesAction}
      renderRow={(r) => <CategoryRow {...r} />}
    />
  );
}
