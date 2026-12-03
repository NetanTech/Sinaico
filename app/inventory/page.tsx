import { Suspense } from "react";
import { Inventory } from "../../src/screens/Inventory";

export default function InventoryPage() {
  return (
    <Suspense>
      <Inventory />
    </Suspense>
  );
}
