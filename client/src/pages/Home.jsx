import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { formatSom } from '../lib/format.js';
import { usePrefs } from '../context/PrefsContext.jsx';
import { CarSilhouette } from '../assets/silhouettes/CarSilhouette.jsx';
import { Button } from '../components/Button.jsx';
import { CarCard } from '../components/CarCard.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import styles from './Home.module.css';

const STEPS = [
  {
    num: '01',
    title: 'Avtomobilni tanlang',
    desc: "Katalogdagi 15 ta modeldan o'zingizga mosini toping va boshlang'ich to'lovni belgilang.",
  },
  {
    num: '02',
    title: 'Shartlarni hisoblang',
    desc: "12 dan 60 oygacha muddatni tanlang. Oylik to'lov va yillik foiz darhol ko'rinadi.",
  },
  {
    num: '03',
    title: 'Ariza va hujjatlar',
    desc: "Pasport rasmlarini yuklab arizani yuboring. Arizangiz qisqa vaqtda ko'rib chiqiladi.",
  },
  {
    num: '04',
    title: "Oyma-oy to'lov",
    desc: "Tasdiqlangach, kabinet orqali jadval bo'yicha to'lang yoki muddatidan oldin yoping.",
  },
];

const FAQS = [
  {
    q: "Boshlang'ich to'lov eng kami necha foiz?",
    a: "Avtomobil narxining kamida 20 foizini boshlang'ich to'lov sifatida kiritishingiz mumkin. Ko'pi bilan 70 foizgacha ruxsat etiladi.",
  },
  {
    q: 'Yillik foiz stavkasi qanday belgilanadi?',
    a: "Stavka kredit muddatiga bog'liq: 12 oyga 22%, 24 oyga 23.5%, 36 oyga 25%, 48 oyga 26% va 60 oyga 27%.",
  },
  {
    q: 'Kreditni muddatidan oldin yopish mumkinmi?',
    a: "Ha. Istalgan oyda qolgan asosiy qarz va joriy oy foizini to'lab kreditni to'liq yopishingiz mumkin. Qo'shimcha jarima yo'q.",
  },
  {
    q: "To'lov kechiksa qancha jarima hisoblanadi?",
    a: "Kechikkan har bir kun uchun oylik to'lov summasining 0.05 foizi miqdorida penya hisoblanadi, lekin bir to'lovning 20 foizidan oshmaydi.",
  },
  {
    q: 'Qanday hujjatlar kerak?',
    a: "Ariza topshirishda pasportning old va orqa tomoni rasmlari yuklanadi. Daromad ma'lumotnomasi ixtiyoriy.",
  },
  {
    q: 'Bu haqiqiy bank xizmatimi?',
    a: "Yo'q, Karvon — o'quv va namoyish (demo) loyiha. Unda haqiqiy pul harakati va tashqi to'lov shlyuzlari mavjud emas.",
  },
];

export function Home() {
  const navigate = useNavigate();
  const { t } = usePrefs();
  const [cars, setCars] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      api('/api/cars', { skipAuthRedirect: true }),
      api('/api/settings/public', { skipAuthRedirect: true }),
    ])
      .then(([carsRes, settingsRes]) => {
        if (!active) return;
        setCars(carsRes.cars || []);
        setSettings(settingsRes);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const rates = settings?.rates || { 12: 22, 24: 23.5, 36: 25, 48: 26, 60: 27 };
  const sampleCar = cars[3] || cars[0];

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <svg className={styles.patternBg} aria-hidden="true" width="100%" height="100%">
          <defs>
            <pattern id="islimi" width="64" height="64" patternUnits="userSpaceOnUse">
              <path
                d="M32 4C44 4 60 20 60 32C60 44 44 60 32 60C20 60 4 44 4 32C4 20 20 4 32 4ZM32 16C24 16 16 24 16 32C16 40 24 48 32 48C40 48 48 40 48 32C48 24 40 16 32 16Z"
                fill="none"
                stroke="#0C5B49"
                strokeWidth="1.2"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#islimi)" opacity="0.06" />
        </svg>

        <div className={`container ${styles.heroGrid}`}>
          <div className={styles.heroLeft}>
            <span className={styles.kicker}>{t('hero.kicker')}</span>
            <h1>{t('hero.title')}</h1>
            <p className={styles.lead}>
              {t('hero.lead')}
            </p>
            <div className={styles.heroBtns}>
              <Button variant="primary" onClick={() => navigate('/credit')}>
                {t('hero.calcBtn')}
              </Button>
              <Button variant="secondary" onClick={() => navigate('/credit')}>
                {t('hero.carsBtn')}
              </Button>
            </div>
            <div className={styles.statsRow}>
              <div className={styles.statItem}>
                <strong className="mono">15 ta</strong>
                <span>avtomobil</span>
              </div>
              <div className={styles.statItem}>
                <strong className="mono">12–60 oy</strong>
                <span>qulay muddat</span>
              </div>
              <div className={styles.statItem}>
                <strong className="mono">22% dan</strong>
                <span>yillik stavka</span>
              </div>
            </div>
          </div>

          <div className={styles.heroRight}>
            <div className={styles.arch}>
              <div className={styles.carPop}>
                <CarSilhouette bodyType="sedan" colorHex="#0C5B49" />
              </div>
            </div>
            <div className={styles.tiltCard}>
              <span className={styles.tiltLabel}>Namuna hisob</span>
              <strong className={styles.tiltTitle}>
                {sampleCar ? sampleCar.name : 'Chevrolet Cobalt'}
              </strong>
              <div className={styles.tiltRow}>
                <span>Boshlang&apos;ich (20%)</span>
                <span className="mono">
                  {sampleCar ? formatSom(Math.round(sampleCar.price * 0.2)) : "33 600 000 so'm"}
                </span>
              </div>
              <div className={styles.tiltRow}>
                <span>Oyiga (60 oy)</span>
                <strong className={`${styles.tiltMonthly} mono`}>
                  {sampleCar?.minMonthly ? formatSom(sampleCar.minMonthly) : "4 028 000 so'm"}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={`container ${styles.section}`}>
        <div className={styles.secHead}>
          <h2>{t('home.stepsTitle')}</h2>
          <p>To&apos;rt oddiy qadamda avtomobil egasi bo&apos;ling.</p>
        </div>
        <div className={styles.stepsGrid}>
          {STEPS.map((s) => (
            <div key={s.num} className={styles.stepCard}>
              <span className={`${styles.stepNum} mono`}>{s.num}</span>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={`container ${styles.section}`}>
        <div className={styles.secHeadRow}>
          <div>
            <h2>{t('home.popularTitle')}</h2>
            <p>Katalogdagi eng ko&apos;p tanlanadigan modellar.</p>
          </div>
          <Link to="/credit" className={styles.allLink}>
            Barchasini ko&apos;rish →
          </Link>
        </div>

        {loading ? (
          <div className={styles.carousel}>
            {[1, 2, 3].map((i) => (
              <div key={i} className={styles.carouselItem}>
                <Skeleton height="280px" radius="14px" />
              </div>
            ))}
          </div>
        ) : (
          <div className={styles.carousel}>
            {cars.slice(0, 6).map((car) => (
              <div key={car._id} className={styles.carouselItem}>
                <CarCard
                  car={car}
                  onSelect={() => navigate(`/credit?car=${car._id}`)}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={`container ${styles.section}`}>
        <div className={styles.termsGrid}>
          <div className={styles.termsText}>
            <h2>{t('home.termsTitle')}</h2>
            <p>
              Kredit shartlari oldindan aniq belgilangan. Boshlang&apos;ich to&apos;lov{' '}
              <strong className="mono">{settings?.minDownPaymentPercent ?? 20}%</strong> dan{' '}
              <strong className="mono">{settings?.maxDownPaymentPercent ?? 70}%</strong> gacha.
            </p>
            <p>
              Kechikish jarimasi: kuniga{' '}
              <strong className="mono">{settings?.penaltyDailyPercent ?? 0.05}%</strong>, bir
              oylik to&apos;lov summasining{' '}
              <strong className="mono">{settings?.penaltyMaxPercent ?? 20}%</strong> idan
              oshmaydi.
            </p>
          </div>
          <div className={styles.ratesCard}>
            <table className={styles.ratesTable}>
              <thead>
                <tr>
                  <th>Muddat</th>
                  <th>Yillik foiz</th>
                </tr>
              </thead>
              <tbody>
                {[12, 24, 36, 48, 60].map((m) => (
                  <tr key={m}>
                    <td className="mono">{m} oy</td>
                    <td className="mono">{rates[m] ?? rates[String(m)]}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className={`container ${styles.section}`}>
        <div className={styles.secHead}>
          <h2>{t('home.faqTitle')}</h2>
        </div>
        <div className={styles.faqList}>
          {FAQS.map((item) => (
            <details key={item.q} className={styles.faqItem}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
