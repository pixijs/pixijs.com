import clsx from 'clsx';
import Card from '@site/src/components/ui/Card';
import Icon from '@site/src/components/ui/Icon';
import SectionHead from '@site/src/components/ui/SectionHead';
import { ECOSYSTEM_PACKAGES } from '@site/src/data/packages';
import styles from '../classes';
import { ECOSYSTEM } from '../content/ecosystem';
import Still from '../Still';

import type { CSSProperties } from 'react';

const ORDER = Object.keys(ECOSYSTEM);
const PACKAGES = [...ECOSYSTEM_PACKAGES].sort((a, b) => ORDER.indexOf(a.token) - ORDER.indexOf(b.token));

/**
 * The packages to combine with PixiJS, the rail's list in the order of `ECOSYSTEM`, each with the line that
 * installs it. One with a still leads the grid from its corner; phones swipe through them in a row.
 */
export default function Ecosystem() {
  return (
    <>
      <SectionHead
        className={styles.head}
        eyebrow="ECOSYSTEM"
        title="Build your games and apps with our tools."
        lede="PixiJS is the engine. Combine these packages with it to pack your art, animate characters, build menus and add sound and effects."
        id="ecosystem-title"
      />
      <ul className={styles.ecosystem}>
        {PACKAGES.map(({ label, token, href }) => {
          const { text, install, still } = ECOSYSTEM[token];

          return (
            <li key={token} className={clsx(styles.ecoItem, still && styles.ecoFeature)} data-reveal="">
              <Card
                variant="link"
                to={href}
                accent={`var(--px-pkg-${token})`}
                media={still && <Still name={still} height={500} className={styles.ecoStill} />}
              >
                <h3 className={styles.ecoName} style={{ '--dot': `var(--px-pkg-${token})` } as CSSProperties}>
                  <span className={styles.ecoDot} aria-hidden="true" />
                  {label}
                  <Icon name="external" size={13} strokeWidth={2} className={styles.ecoOut} />
                </h3>
                <p>{text}</p>
                <code className={styles.ecoInstall}>{install}</code>
              </Card>
            </li>
          );
        })}
      </ul>
    </>
  );
}
