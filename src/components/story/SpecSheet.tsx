import { ChevronDown } from "lucide-react";
import type { SpecTableDef } from "../../data/moduleStories";
import styles from "./SpecSheet.module.css";

type SpecSheetProps = {
  tables: SpecTableDef[];
};

/** Full engineering detail, tucked away until someone asks for it. */
export function SpecSheet({ tables }: SpecSheetProps) {
  return (
    <div className={styles.sheet}>
      {tables.map((table, index) => (
        <details key={table.title} className={styles.group} open={index === 0 ? undefined : undefined}>
          <summary className={styles.summary}>
            <span>{table.title}</span>
            <ChevronDown size={20} className={styles.chevron} aria-hidden="true" />
          </summary>
          <div className={styles.scroller}>
            <table className={styles.table}>
              <thead>
                <tr>
                  {table.columns.map((c) => (
                    <th key={c} scope="col">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row) => (
                  <tr key={row[0]}>
                    {row.map((cell, i) => (
                      <td key={i} data-label={table.columns[i]}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ))}
    </div>
  );
}
