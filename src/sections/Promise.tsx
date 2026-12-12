import { Reveal } from "../components/Reveal";
import { promise } from "../data/content";
import styles from "./Promise.module.css";

export function Promise() {
  return (
    <section id="promise" className={styles.section} aria-label="Modular by design">
      <div className="container">
        <Reveal>
          <p className="eyebrow">{promise.eyebrow}</p>
          <h2 className={styles.headline}>{promise.headline}</h2>
          <p className={styles.body}>{promise.body}</p>
          <dl className={styles.badges}>
            {promise.badges.map((b) => (
              <div key={b.label}>
                <dt>{b.value}</dt>
                <dd>{b.label}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </section>
  );
}
