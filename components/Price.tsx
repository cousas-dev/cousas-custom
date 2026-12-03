import { formatMoney, parsePrice } from "@/lib/format";
import type { Product } from "@/lib/shop/types";

export function Price({
  product,
  className = "",
}: {
  product: Product;
  className?: string;
}) {
  const price = parsePrice(product.price);
  const regular = parsePrice(product.regular_price);

  if (price === null)
    return <span className={className}>Consultar precio</span>;

  if (product.on_sale && regular !== null && regular > price) {
    return (
      <span className={className}>
        <span>{formatMoney(price)}</span>{" "}
        <s className="text-soft">{formatMoney(regular)}</s>
      </span>
    );
  }

  return <span className={className}>{formatMoney(price)}</span>;
}
