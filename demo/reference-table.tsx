import type { ReactNode } from "react";
import "./reference-table.css";

export function ReferenceTable({
  id,
  headers,
  rows,
}: {
  id: string;
  headers: string[];
  rows: ReactNode[][];
}) {
  return (
    <div className="reference-table" id={id} role="table">
      <div role="row">
        {headers.map((h) => (
          <span role="columnheader" key={h}>
            {h}
          </span>
        ))}
      </div>
      {rows.map((row, i) => (
        <div role="row" key={i}>
          {row.map((cell, j) => (
            <span role="cell" key={headers[j]}>
              {cell}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
