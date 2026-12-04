import { useState } from 'react';
import trafficLightUrl from '@/assets/traffic-light.svg';
import styles from '@/components/LotteriesLegendBanner.module.css';

type Props = {
  budgetRub: number;
};

const STORAGE_KEY = 'loto-legend-banner-collapsed';

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function LotteriesLegendBanner({ budgetRub }: Props) {
  const [collapsed, setCollapsed] = useState(readCollapsed);

  function toggle() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  }

  return (
    <aside
      className={`${styles.banner} ${collapsed ? styles.bannerCollapsed : ''}`}
      aria-label="Легенда светофора"
      data-collapsed={collapsed ? 'true' : 'false'}
    >
      <button
        type="button"
        className={styles.toggle}
        onClick={toggle}
        aria-expanded={!collapsed}
        aria-controls="lotteries-legend-body"
        title={collapsed ? 'Развернуть' : 'Свернуть'}
      >
        {collapsed ? '▼' : '▲'}
        <span className={styles.toggleLabel}>{collapsed ? 'Развернуть' : 'Свернуть'}</span>
      </button>

      <div id="lotteries-legend-body" className={styles.body}>
        <div className={styles.inner}>
          <img className={styles.trafficLight} src={trafficLightUrl} alt="" width={48} height={101} />
          <div className={styles.legend}>
            <div className={styles.line}>
              <span className={`${styles.dot} ${styles.dotRed}`} aria-hidden />
              <span className={`${styles.slogan} ${styles.sloganRed}`}>Еще не время</span>
            </div>
            <div className={styles.line}>
              <span className={`${styles.dot} ${styles.dotYellow}`} aria-hidden />
              <span className={`${styles.slogan} ${styles.sloganYellow}`}>Можно, а зачем?</span>
            </div>
            <div className={styles.line}>
              <span className={`${styles.dot} ${styles.dotGreen}`} aria-hidden />
              <span className={`${styles.slogan} ${styles.sloganGreen}`}>Газу, газу!</span>
            </div>
          </div>
        </div>
        <p className={styles.hint}>
          Устали обновлять Столото в надежде поймать «тот самый» суперприз? Мы следим за тиражами за вас: цвет строки — сигнал выгоды, рядом — шансы
          на билет и на {budgetRub.toLocaleString('ru-RU')} ₽. Настройте свои пороги — и получите уведомление, когда загорится ваш зелёный.
        </p>
      </div>
    </aside>
  );
}
