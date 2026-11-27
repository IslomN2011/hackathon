import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { compressImage } from '../lib/compressImage.js';
import { formatDateUz, formatSom } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useCountUp } from '../hooks/useCountUp.js';
import { Button } from '../components/Button.jsx';
import { CarCard } from '../components/CarCard.jsx';
import { Field } from '../components/Field.jsx';
import { Sheet } from '../components/Sheet.jsx';
import { Slider } from '../components/Slider.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import styles from './Credit.module.css';

const TERMS = [12, 24, 36, 48, 60];

export function Credit() {
  const { user, refresh: refreshAuth } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [mode, setMode] = useState('cash'); // 'cash' | 'car'

  // Pul krediti holati
  const [cashAmount, setCashAmount] = useState(25_000_000);
  const [cashMonths, setCashMonths] = useState(24);
  const [cashPurpose, setCashPurpose] = useState('');
  const [cashPlan, setCashPlan] = useState(null);
  const [cashCalcLoading, setCashCalcLoading] = useState(false);
  const [cashShowSchedule, setCashShowSchedule] = useState(false);
  const [cashDocsOpen, setCashDocsOpen] = useState(false);

  // Avtomobil katalogi holati
  const [cars, setCars] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [bodyType, setBodyType] = useState('');
  const [sort, setSort] = useState('price_asc');

  const [selectedCar, setSelectedCar] = useState(null);
  const [downPercent, setDownPercent] = useState(20);
  const [months, setMonths] = useState(36);
  const [plan, setPlan] = useState(null);
  const [calcLoading, setCalcLoading] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);

  const [step, setStep] = useState('calc'); // 'calc' | 'docs'
  const [passportFront, setPassportFront] = useState(null);
  const [passportBack, setPassportBack] = useState(null);
  const [incomeFile, setIncomeFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const animatedMonthly = useCountUp(plan?.monthlyPayment || 0);
  const animatedCashMonthly = useCountUp(cashPlan?.monthlyPayment || 0);

  useEffect(() => {
    api('/api/settings/public', { skipAuthRedirect: true })
      .then(setSettings)
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (bodyType) params.set('bodyType', bodyType);
    if (sort) params.set('sort', sort);

    api(`/api/cars?${params.toString()}`, { skipAuthRedirect: true })
      .then((res) => {
        const list = res.cars || [];
        setCars(list);
        const preCarId = searchParams.get('car');
        if (preCarId && !selectedCar) {
          const found = list.find((c) => c._id === preCarId);
          if (found) {
            setMode('car');
            openCalculator(found);
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, bodyType, sort]);

  // Pul krediti kalkulyatori
  useEffect(() => {
    if (mode !== 'cash') return;
    setCashCalcLoading(true);
    const timer = setTimeout(() => {
      api('/api/calc', {
        method: 'POST',
        body: { loanType: 'cash', price: cashAmount, downPayment: 0, months: cashMonths },
        skipAuthRedirect: true,
      })
        .then(setCashPlan)
        .catch((err) => push(err.message, 'error'))
        .finally(() => setCashCalcLoading(false));
    }, 200);
    return () => clearTimeout(timer);
  }, [mode, cashAmount, cashMonths, push]);

  const minPct = Number(settings?.minDownPaymentPercent ?? 20);
  const maxPct = Number(settings?.maxDownPaymentPercent ?? 70);

  const openCalculator = (car) => {
    setSelectedCar(car);
    setDownPercent(minPct);
    setMonths(36);
    setShowSchedule(false);
    setStep('calc');
  };

  useEffect(() => {
    if (!selectedCar) return;
    const downPayment = Math.round((selectedCar.price * downPercent) / 100);
    setCalcLoading(true);

    const timer = setTimeout(() => {
      api('/api/calc', {
        method: 'POST',
        body: { loanType: 'car', carId: selectedCar._id, downPayment, months },
        skipAuthRedirect: true,
      })
        .then(setPlan)
        .catch((err) => push(err.message, 'error'))
        .finally(() => setCalcLoading(false));
    }, 200);

    return () => clearTimeout(timer);
  }, [selectedCar, downPercent, months, push]);

  const handleProceedToApply = () => {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent('/credit')}`);
      return;
    }
    if (mode === 'cash') {
      setCashDocsOpen(true);
    } else {
      setStep('docs');
    }
  };

  const handleSubmitLoan = async (e) => {
    e.preventDefault();
    const isCash = mode === 'cash' && !selectedCar;
    if (!isCash && (!selectedCar || !plan)) return;
    if (isCash && !cashPlan) return;

    const hasExistingDocs =
      user?.documents?.passportFrontId && user?.documents?.passportBackId;

    if (!hasExistingDocs && (!passportFront || !passportBack)) {
      push("Pasportning old va orqa tomoni rasmlarini yuklang.", 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (passportFront || passportBack || incomeFile) {
        const fd = new FormData();
        if (passportFront) fd.append('passportFront', await compressImage(passportFront));
        if (passportBack) fd.append('passportBack', await compressImage(passportBack));
        if (incomeFile) fd.append('income', await compressImage(incomeFile));
        await api('/api/me/documents', { method: 'POST', body: fd });
        await refreshAuth();
      }

      if (isCash) {
        await api('/api/loans/apply', {
          method: 'POST',
          body: {
            loanType: 'cash',
            amount: cashAmount,
            months: cashMonths,
            purpose: cashPurpose,
          },
        });
        setCashDocsOpen(false);
      } else {
        await api('/api/loans/apply', {
          method: 'POST',
          body: {
            loanType: 'car',
            carId: selectedCar._id,
            downPayment: plan.downPayment,
            months,
          },
        });
        setSelectedCar(null);
      }

      push("Arizangiz qabul qilindi! Holatni kabinetda kuzatishingiz mumkin.", 'success');
      navigate('/app/loans');
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.head}>
        <div>
          <h1>Kredit olish</h1>
          <p>Pul krediti yoki qo&apos;shimcha buyumlarni (avtomobillarni) tanlab hisoblang.</p>
        </div>

        <div className={styles.modeTabs} role="tablist" aria-label="Kredit turi">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'cash'}
            className={mode === 'cash' ? styles.modeActive : styles.modeTab}
            onClick={() => setMode('cash')}
          >
            Pul krediti
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'car'}
            className={mode === 'car' ? styles.modeActive : styles.modeTab}
            onClick={() => setMode('car')}
          >
            Qo&apos;shimcha buyumlar (Avtomobillar)
          </button>
        </div>
      </div>

      {mode === 'cash' ? (
        <div className={styles.cashCard}>
          <div className={styles.cashTop}>
            <div>
              <h2>Pul krediti kalkulyatori</h2>
              <p style={{ color: 'var(--muted)', fontSize: 14, marginTop: 4 }}>
                Tasdiqlangach, summa virtual kartangiz balansiga tushadi. Boshlang&apos;ich to&apos;lov talab qilinmaydi.
              </p>
            </div>
          </div>

          <Slider
            label="Kredit summasi"
            min={5_000_000}
            max={200_000_000}
            step={1_000_000}
            value={cashAmount}
            onChange={setCashAmount}
            formatValue={(v) => formatSom(v)}
          />

          <div className={styles.termsBlock}>
            <span className={styles.blockLabel}>Kredit muddati</span>
            <div className={styles.termBtns}>
              {TERMS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setCashMonths(t)}
                  className={`${styles.termBtn} ${cashMonths === t ? styles.termActive : ''}`}
                >
                  {t} oy
                </button>
              ))}
            </div>
          </div>

          <Field
            label="Maqsad yoki qo'shimcha buyum nomi (ixtiyoriy)"
            value={cashPurpose}
            onChange={(e) => setCashPurpose(e.target.value)}
            placeholder="Masalan, Ta'mirlash yoki texnika"
            maxLength={120}
          />

          {cashPlan && (
            <div className={styles.resultBox}>
              <div className={styles.mainResult}>
                <span>Oylik to&apos;lov</span>
                <strong className={`${styles.monthlyBig} mono`}>
                  {cashCalcLoading ? '…' : formatSom(animatedCashMonthly)}
                </strong>
              </div>
              <div className={styles.resRow}>
                <span>Yillik foiz stavkasi</span>
                <strong className="mono">{cashPlan.annualRate}%</strong>
              </div>
              <div className={styles.resRow}>
                <span>Jami to&apos;lov</span>
                <span className="mono">{formatSom(cashPlan.totalPayment)}</span>
              </div>
              <div className={styles.resRow}>
                <span>Ortiqcha to&apos;lov (foiz)</span>
                <span className="mono">{formatSom(cashPlan.totalInterest)}</span>
              </div>

              <button
                type="button"
                className={styles.scheduleToggle}
                onClick={() => setCashShowSchedule((v) => !v)}
              >
                {cashShowSchedule ? "To'lov jadvalini yashirish" : "To'lov jadvalini ko'rish"}
              </button>

              {cashShowSchedule && (
                <div className={styles.scheduleBox}>
                  <table className={styles.scheduleTable}>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Sana</th>
                        <th>To&apos;lov</th>
                        <th>Qoldiq</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cashPlan.schedule?.map((row) => (
                        <tr key={row.index}>
                          <td className="mono">{row.index}</td>
                          <td className="mono">{formatDateUz(row.dueDate)}</td>
                          <td className="mono">{formatSom(row.payment)}</td>
                          <td className="mono">{formatSom(row.balance)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          <Button variant="primary" fullWidth onClick={handleProceedToApply} disabled={!cashPlan}>
            Pul kreditiga ariza topshirish
          </Button>
        </div>
      ) : (
        <>
          <div className={styles.filters}>
            <input
              type="search"
              placeholder="Model yoki brend qidirish…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className={styles.searchInput}
              aria-label="Avtomobil qidirish"
            />
            <select
              value={bodyType}
              onChange={(e) => setBodyType(e.target.value)}
              className={styles.select}
              aria-label="Kuzov turi"
            >
              <option value="">Barcha kuzovlar</option>
              <option value="sedan">Sedan</option>
              <option value="hatchback">Xetchbek</option>
              <option value="SUV">SUV</option>
              <option value="minivan">Miniven</option>
            </select>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className={styles.select}
              aria-label="Saralash"
            >
              <option value="price_asc">Arzonidan qimmatiga</option>
              <option value="price_desc">Qimmatidan arzoniga</option>
              <option value="name">Nom bo&apos;yicha</option>
            </select>
          </div>

          {loading ? (
            <div className={styles.grid}>
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Skeleton key={i} height="300px" radius="14px" />
              ))}
            </div>
          ) : cars.length === 0 ? (
            <div className={styles.empty}>So&apos;rovingiz bo&apos;yicha avtomobil topilmadi.</div>
          ) : (
            <div className={styles.grid}>
              {cars.map((car) => (
                <CarCard key={car._id} car={car} onSelect={openCalculator} />
              ))}
            </div>
          )}
        </>
      )}

      <Sheet
        open={Boolean(selectedCar) || cashDocsOpen}
        onClose={() => {
          setSelectedCar(null);
          setCashDocsOpen(false);
        }}
        title={selectedCar ? selectedCar.name : 'Pul krediti — Hujjatlar'}
      >
        {selectedCar && step === 'calc' && (
          <div className={styles.calcWrap}>
            <div className={styles.carSummary}>
              <span>Narxi</span>
              <strong className="mono">{formatSom(selectedCar.price)}</strong>
            </div>

            <Slider
              label={`Boshlang'ich to'lov (${downPercent}%)`}
              min={minPct}
              max={maxPct}
              step={5}
              value={downPercent}
              onChange={setDownPercent}
              formatValue={(pct) => formatSom(Math.round((selectedCar.price * pct) / 100))}
            />

            <div className={styles.termsBlock}>
              <span className={styles.blockLabel}>Kredit muddati</span>
              <div className={styles.termBtns}>
                {TERMS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setMonths(t)}
                    className={`${styles.termBtn} ${months === t ? styles.termActive : ''}`}
                  >
                    {t} oy
                  </button>
                ))}
              </div>
            </div>

            {plan && (
              <div className={styles.resultBox}>
                <div className={styles.mainResult}>
                  <span>Oylik to&apos;lov</span>
                  <strong className={`${styles.monthlyBig} mono`}>
                    {calcLoading ? '…' : formatSom(animatedMonthly)}
                  </strong>
                </div>
                <div className={styles.resRow}>
                  <span>Yillik foiz stavkasi</span>
                  <strong className="mono">{plan.annualRate}%</strong>
                </div>
                <div className={styles.resRow}>
                  <span>Kredit summasi</span>
                  <span className="mono">{formatSom(plan.principal)}</span>
                </div>
                <div className={styles.resRow}>
                  <span>Jami to&apos;lov</span>
                  <span className="mono">{formatSom(plan.totalPayment)}</span>
                </div>
                <div className={styles.resRow}>
                  <span>Ortiqcha to&apos;lov (foiz)</span>
                  <span className="mono">{formatSom(plan.totalInterest)}</span>
                </div>

                <button
                  type="button"
                  className={styles.scheduleToggle}
                  onClick={() => setShowSchedule((v) => !v)}
                >
                  {showSchedule ? "To'lov jadvalini yashirish" : "To'lov jadvalini ko'rish"}
                </button>

                {showSchedule && (
                  <div className={styles.scheduleBox}>
                    <table className={styles.scheduleTable}>
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Sana</th>
                          <th>To&apos;lov</th>
                          <th>Qoldiq</th>
                        </tr>
                      </thead>
                      <tbody>
                        {plan.schedule?.map((row) => (
                          <tr key={row.index}>
                            <td className="mono">{row.index}</td>
                            <td className="mono">{formatDateUz(row.dueDate)}</td>
                            <td className="mono">{formatSom(row.payment)}</td>
                            <td className="mono">{formatSom(row.balance)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            <Button variant="primary" fullWidth onClick={handleProceedToApply} disabled={!plan}>
              Ariza topshirish
            </Button>
          </div>
        )}

        {((selectedCar && step === 'docs') || cashDocsOpen) && (
          <form onSubmit={handleSubmitLoan} className={styles.docsForm}>
            <p className={styles.docsNote}>
              Ariza uchun pasportingizning old va orqa tomonini yuklang. Daromad ma&apos;lumotnomasi ixtiyoriy.
            </p>
            <Field label="Pasport old tomoni (jpg, png, pdf)">
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => setPassportFront(e.target.files?.[0] || null)}
              />
            </Field>
            <Field label="Pasport orqa tomoni (jpg, png, pdf)">
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => setPassportBack(e.target.files?.[0] || null)}
              />
            </Field>
            <Field label="Daromad ma'lumotnomasi (ixtiyoriy)">
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => setIncomeFile(e.target.files?.[0] || null)}
              />
            </Field>
            <div className={styles.docsActions}>
              <Button
                variant="secondary"
                onClick={() => {
                  if (cashDocsOpen) setCashDocsOpen(false);
                  else setStep('calc');
                }}
              >
                Orqaga
              </Button>
              <Button type="submit" variant="primary" loading={submitting}>
                Arizani yuborish
              </Button>
            </div>
          </form>
        )}
      </Sheet>
    </div>
  );
}
