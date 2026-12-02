"use client";
import { useEffect } from "react";
import {
  hasStrikePrice,
  isSaleProduct,
  money,
  type Product,
} from "@/lib/data";
import { Photo } from "./ui";
const label = (key: string) =>
  key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (value) => value.toUpperCase());
function DetailGroup({
  title,
  values,
}: {
  title: string;
  values: [string, string][];
}) {
  if (!values.length) return null;
  return (
    <section className="print-group">
      <h3>{title}</h3>
      <dl>
        {values.map(([key, value]) => (
          <div key={key}>
            <dt>{label(key)}</dt>
            <dd className="preserve-lines">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
export function PrintSheet({ products }: { products: Product[] }) {
  useEffect(() => {
    const timer = window.setTimeout(() => window.print(), 400);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <main className="print-sheet">
      <header className="print-header">
        <h1>RK Luxmnl — selected products</h1>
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
            <col className="print-product-column" />
            <col className="print-description-column" />
            <col className="print-details-column" />
            <col className="print-price-column" />
          </colgroup>
          <thead>
            <tr>
              <th>Product</th>
              <th>Description</th>
              <th>Details</th>
              <th>Price</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr className="print-product" key={p.id}>
                <td className="print-product-cell">
                  <Photo
                    className="print-photo"
                    src={p.images[0]}
                    alt={p.name}
                    priority
                  />
                  <span className="eyebrow">{p.categories.join(" · ")}</span>
                  <h2>{p.name}</h2>
                  {isSaleProduct(p) && (
                    <span className="print-badge">ON SALE</span>
                  )}
                </td>
                <td className="print-description preserve-lines">
                  {p.description}
                </td>
                <td className="print-details">
                  <DetailGroup
                    title="Specifications"
                    values={Object.entries(p.specifications).filter(
                      ([key, value]) =>
                        key !== "inclusions" && Boolean(value?.trim()),
                    )}
                  />
                  <DetailGroup
                    title="Policies"
                    values={Object.entries(p.policies).filter(([, value]) =>
                      Boolean(value?.trim()),
                    )}
                  />
                  <DetailGroup
                    title="Authenticity and certificate"
                    values={
                      [
                        ["authenticityText", p.authenticityText],
                        ["certificateType", p.certificateType],
                        ["certificateNumber", p.certificateNumber],
                        ["certificateIssuer", p.certificateIssuer],
                      ].filter(([, value]) => Boolean(value?.trim())) as [
                        string,
                        string,
                      ][]
                    }
                  />
                </td>
                <td className="print-price">
                  {hasStrikePrice(p) && <s>{money(p.originalPrice)}</s>}{" "}
                  {money(p.price)}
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
