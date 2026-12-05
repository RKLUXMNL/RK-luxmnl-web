"use client";
import { useEffect } from "react";
import { hasStrikePrice, money, type Product } from "@/lib/data";
import { Photo } from "./ui";
const specLabel = (key: string) =>
  ({
    carat: "Gemstones Carat Weight",
    metal: "Metal Type",
    weight: "Weight",
    size: "Size",
    setting: "Setting",
    inclusions: "Inclusions",
    otherDetails: "Other Details",
  })[key] ||
  key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (value) => value.toUpperCase());
const text = (value: string | null | undefined) => value?.trim() || "—";
function otherDetails(product: Product) {
  const specs = Object.entries(product.specifications).filter(
    ([key, value]) =>
      !["size", "carat", "metal", "weight"].includes(key) && Boolean(value?.trim()),
  );
  const policies = Object.entries(product.policies).filter(([, value]) =>
    Boolean(value?.trim()),
  );
  const authenticity = product.authenticityEnabled
    ? [
        ["Authenticity", product.authenticityText],
        ["Certificate type", product.certificateType],
        ["Certificate number", product.certificateNumber],
        ["Certificate issuer", product.certificateIssuer],
      ].filter(([, value]) => Boolean(value?.trim()))
    : [];
  const values = [
    ...specs.map(([key, value]) => [specLabel(key), value] as const),
    ...policies.map(([key, value]) => [specLabel(key), value] as const),
    ...authenticity,
  ];
  if (!values.length) return "—";
  return values.map(([label, value]) => `${label}: ${value}`).join("\n");
}
export function PrintSheet({ products }: { products: Product[] }) {
  useEffect(() => {
    const timer = window.setTimeout(() => window.print(), 400);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <main className="print-sheet">
      <header className="print-header">
        <div>
          <p className="eyebrow">RK LUXMNL</p>
          <h1>Selected products catalog</h1>
        </div>
        <p>
          {new Date().toLocaleDateString("en-PH", {
            dateStyle: "long",
          })}
        </p>
      </header>
      <button className="btn print-button" onClick={() => window.print()}>
        Print page
      </button>
      {products.length ? (
        <table className="print-table">
          <colgroup>
            <col className="print-col-picture" />
            <col className="print-col-description" />
            <col className="print-col-size" />
            <col className="print-col-carat" />
            <col className="print-col-metal" />
            <col className="print-col-weight" />
            <col className="print-col-other" />
            <col className="print-col-price" />
          </colgroup>
          <thead>
            <tr>
              <th>Picture</th>
              <th>Description</th>
              <th>Size</th>
              <th>Carat</th>
              <th>Metal</th>
              <th>Weight</th>
              <th>Other Details</th>
              <th>Prices</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr className="print-product" key={p.id}>
                <td className="print-picture-cell">
                  {p.images[0] ? (
                    <Photo
                      className="print-photo"
                      src={p.images[0]}
                      alt={p.name}
                      priority
                    />
                  ) : (
                    <span className="print-empty-photo">—</span>
                  )}
                </td>
                <td className="print-description-cell">
                  <p className="print-product-name">{p.name}</p>
                  <p className="print-description preserve-lines">
                    {text(p.description)}
                  </p>
                </td>
                <td className="print-spec-cell">{text(p.specifications.size)}</td>
                <td className="print-spec-cell">{text(p.specifications.carat)}</td>
                <td className="print-spec-cell">{text(p.specifications.metal)}</td>
                <td className="print-spec-cell">{text(p.specifications.weight)}</td>
                <td className="print-other-cell preserve-lines">
                  {otherDetails(p)}
                </td>
                <td className="print-price">
                  {hasStrikePrice(p) && <s>{money(p.originalPrice)}</s>}
                  <span>{money(p.price)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>No products selected.</p>
      )}
    </main>
  );
}
