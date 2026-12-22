import { discountPercent, formatFcfa } from "@/lib/format";
import { Badge } from "./Badge";

export function Price({
  price,
  compareAt,
}: {
  price: number;
  compareAt?: number | null;
}) {
  const discount = discountPercent(price, compareAt);
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="text-brand-strong font-medium">{formatFcfa(price)}</span>
      {discount !== null && compareAt && (
        <>
          <del className="text-muted text-sm">
            <span className="sr-only">Prix d&apos;origine : </span>
            {formatFcfa(compareAt)}
          </del>
          <Badge>-{discount}&nbsp;%</Badge>
        </>
      )}
    </p>
  );
}
