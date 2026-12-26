// Driver sign-up in 3 steps: (1) city, vehicle and one box accepting the terms; (2) before the first job: licence and a rear photo;
// (3) before the first payout: bank in Stripe and the SIN or BN.
import { useEffect, useState, type ReactNode } from 'react';
import { api } from '../../lib/api';
import { Link, useApp, useLoad, useLocation } from '../../lib/app';
import { ErrorSummary, useFormErrors, type Errors } from '../../lib/form';
import { dollarsToCents, dayTime } from '../../lib/format';
import { track } from '../../lib/track';
import type { DriverOverview } from '../../lib/types';
import { Button, Card, Check, CityInput, ErrorBox, Field, Loading, Notice, PageHead, PhotoUpload, Pill, RequireAuth, cityLabel } from '../../lib/ui';

export function Setup() {
  return <RequireAuth><SetupPage /></RequireAuth>;
}

const VEHICLES = ['car', 'suv', 'pickup', 'van', 'cargo_van', 'box_truck', 'tow_truck', 'car_hauler'] as const;
const INSURANCE = ['insurance_auto', 'insurance_commercial', 'insurance_cargo'] as const;
type Act = (f: () => Promise<unknown>) => Promise<boolean>;

function SetupPage() {
  const { t, me, refreshMe, err } = useApp();
  const { query } = useLocation();
  const { data, error, loading, reload, setData } = useLoad<DriverOverview | null>(() => (me?.driver ? api.driver() : Promise.resolve(null)), [me?.driver ? 1 : 0]);
  // item-value limits can be switched off on the server (CARGO_LIMITS); then there is no limit to raise
  const cfg = useLoad(() => api.config(), []);
  const [actErr, setActErr] = useState<string | null>(null);
  const [editStep1, setEditStep1] = useState(false);
  const done = query.get('done');
  useEffect(() => { if (actErr) document.getElementById('act-err')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, [actErr]);

  // back from Stripe: re-read payout status
  useEffect(() => {
    if (done === 'payouts' && me?.driver) void api.refreshPayouts().then(setData).catch(() => undefined);
    if (done === 'identity' && me?.driver) void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);
  // links like /driver/setup#step2 from the job list: scroll there once the page is drawn
  useEffect(() => {
    if (data && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [data]);

  const act: Act = async (fn) => {
    setActErr(null);
    try {
      await fn();
      await reload();
      await refreshMe();
      return true;
    } catch (e) {
      if ((e as { code?: string })?.code === 'already_approved') {
        await refreshMe();
        await reload();
        return true;
      }
      setActErr(err(e));
      return false;
    }
  };

  if (me?.driver && !data) return loading ? <Loading /> : <ErrorBox error={error} onRetry={reload} />;
  const ck = (k: string) => Boolean(data?.checklist.some((c) => c.key === k && c.done));
  const step1Done = Boolean(data) && ck('profile') && ck('vehicle') && ck('agreement');

  if (!data || !step1Done || editStep1) {
    return (
      <div className="page narrow-page">
        <PageHead title={t('qsTitle')} text={t('qsText')} back={data ? '/driver' : undefined} />
        <StepOne data={data} onDone={async () => { setEditStep1(false); await refreshMe(); await reload(); }} />
      </div>
    );
  }

  const d = data.driver;
  const v = data.vehicles[0];
  const city = data.driver.homeCity ?? '';
  const step2Done = ck('license') && ck('vehicle_photos');
  const payoutsDone = d.payoutsEnabled;
  const taxDone = ck('tax_info');
  return (
    <div className="page narrow-page">
      <PageHead title={t('driverSetupTitle')} back="/driver" />
      {actErr ? <div id="act-err"><Notice tone="bad">{actErr}</Notice></div> : null}

      <Step id="step1" n={1} title={t('st1Title')} done>
        <div className="row between">
          <span>{city}{v ? ` · ${t(`vt_${v.type}` as 'vt_car')} · ${v.make}${v.model && v.model !== '-' ? ` ${v.model}` : ''}${v.hasTrailer ? ` · ${t('trailer')}` : ''}` : ''}</span>
          <Button small kind="ghost" id="step1-edit" onClick={() => setEditStep1(true)}>{t('st1Change')}</Button>
        </div>
      </Step>

      <Step id="step2" n={2} title={t('st2Title')} done={d.status === 'approved'}>
        {d.status === 'approved' ? <Notice tone="go">{t('st2Approved')}</Notice> : d.status === 'pending' ? <Notice tone="wait">{t('st2Pending')}</Notice> : null}
        {d.status === 'rejected' || d.status === 'paused' ? <Notice tone="bad">{t(`ds_${d.status}`)}{d.pausedReason ? ` ${d.pausedReason}` : ''}</Notice> : null}
        <p>{t('st2Text')}</p>
        <Notice>{t('st2Insurance')}</Notice>
        <StepTwoUploads data={data} act={act} />
        <p className="small muted">{t('st2Privacy')}</p>
        <Notice>{t('st2PayNote')}</Notice>
        {d.status === 'draft' || d.status === 'rejected' ? (
          <Button kind="primary" id="submit-driver" onClick={() => {
            if (!step2Done) { setActErr(t('lockedNotApproved')); return; }
            void act(() => api.submitDriver());
          }}>{t('st2Send')}</Button>
        ) : null}
      </Step>

      <Step id="step3" n={3} title={t('st3Title')} done={payoutsDone && taxDone}>
        <p>{t('st3Text')}</p>
        <div className="row between">
          <b>{t('st3Bank')}</b>
          {payoutsDone ? <Pill tone="go">{t('st3Done')}</Pill> : (
            <span className="row">
              <Button small kind="primary" id="start-payouts" onClick={() => act(async () => { const r = await api.payouts(); location.href = r.url; })}>{t('startPayouts')}</Button>
              {d.payoutsStarted ? <Button small kind="ghost" onClick={() => act(() => api.refreshPayouts())}>{t('refreshStatus')}</Button> : null}
            </span>
          )}
        </div>
        <div className="row between">
          <b>{t('st3Tax')}</b>
          {taxDone ? <Pill tone="go">{t('st3Done')}</Pill> : <Link to="/driver/tax" className="btn small" id="tax-link">{t('taxTitle')}</Link>}
        </div>
      </Step>

      {cfg.data?.rules.cargoLimits ? <details className="card section" id="opt-insurance">
        <summary>{t('optTitle')}</summary>
        <div className="stack">
          <p className="small muted">{t('optText')}</p>
          <InsuranceForm data={data} act={act} />
        </div>
      </details> : null}
    </div>
  );
}

function Step({ id, n, title, done, children }: { id: string; n: number; title: string; done?: boolean; children: ReactNode }) {
  return (
    <section className="card section stack" id={id}>
      <h2 className="h3"><span className={`num ${done ? 'done' : ''}`}>{done ? '✓' : n}</span> {title}</h2>
      {children}
    </section>
  );
}

/** Step 1: city, vehicle type, make and model, trailer, and one box accepting the terms. Name, phone and email come from the account. */
function StepOne({ data, onDone }: { data: DriverOverview | null; onDone: () => Promise<void> }) {
  const { t, cities, err } = useApp();
  const f = useFormErrors();
  const home = data?.driver.homeCity ? cities.find((c) => c.city === data.driver.homeCity) : undefined;
  const v0 = data?.vehicles[0];
  const [city, setCity] = useState(home ? cityLabel(home) : '');
  const [type, setType] = useState<(typeof VEHICLES)[number]>((v0?.type as (typeof VEHICLES)[number]) ?? 'pickup');
  const [makeModel, setMakeModel] = useState(v0 ? `${v0.make}${v0.model && v0.model !== '-' ? ` ${v0.model}` : ''}` : '');
  const [trailer, setTrailer] = useState(Boolean(v0?.hasTrailer));
  const [accept, setAccept] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const c = cities.find((x) => cityLabel(x) === city);
  const labels = { city: t('qsCity'), makeModel: t('qsMakeModel'), accept: t('errAcceptAll') };
  const acceptText = t('qsAccept', { terms: '\u0000', agreement: '\u0001' }).split(/(\u0000|\u0001)/);
  return (
    <Card>
      <form className="stack" noValidate onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        const errs: Errors = {
          city: !c ? t('errCity') : '',
          makeModel: makeModel.trim().length < 2 ? t('errMakeModel') : '',
          accept: !accept ? t('errAcceptAll') : '',
        };
        if (!f.check(errs) || !c) return;
        setBusy(true);
        try {
          await api.quickStart({ homeCity: c.city, home: { lat: c.lat, lng: c.lng }, vehicleType: type, makeModel: makeModel.trim(), hasTrailer: trailer, accept: true });
          if (!data) track('driver_form_done');
          await onDone();
        } catch (x) {
          if (!f.fromServer(x, { outside_service_area: 'city' }, { homeCity: 'city', home: 'city', makeModel: 'makeModel', accept: 'accept' })) setError(err(x));
        } finally {
          setBusy(false);
        }
      }}>
        <Field name="city" error={f.errors.city} label={t('qsCity')}><CityInput id="home-city" value={city} onChange={(val) => { setCity(val); f.clear('city'); }} /></Field>
        <div className="grid2">
          <Field label={t('vehicleType')}>
            <select id="vehicle-type" value={type} onChange={(e) => setType(e.target.value as typeof type)}>
              {VEHICLES.map((x) => <option key={x} value={x}>{t(`vt_${x}`)}</option>)}
            </select>
          </Field>
          <Field name="makeModel" error={f.errors.makeModel} label={t('qsMakeModel')}>
            <input id="make-model" placeholder={t('qsMakeModelPh')} value={makeModel} onChange={(e) => { setMakeModel(e.target.value); f.clear('makeModel'); }} />
          </Field>
        </div>
        <label className="check"><input type="checkbox" id="trailer" checked={trailer} onChange={(e) => setTrailer(e.target.checked)} /><span>{t('trailer')}</span></label>
        <Check id="accept-all" name="accept" error={f.errors.accept} checked={accept} onChange={(val) => { setAccept(val); f.clear('accept'); }}>
          {acceptText.map((part, i) => part === '\u0000' ? <a key={i} href="/terms" target="_blank" rel="noopener">{t('termsLink')}</a>
            : part === '\u0001' ? <a key={i} href="/driver-agreement" target="_blank" rel="noopener">{t('driverAgreementLink')}</a>
            : <span key={i}>{part}</span>)}
        </Check>
        <ErrorSummary errors={f.errors} labels={labels} />
        {error ? <Notice tone="bad">{error}</Notice> : null}
        <Button kind="primary" type="submit" id="quick-start" disabled={busy}>{t('qsSubmit')}</Button>
      </form>
    </Card>
  );
}

/** Step 2 uploads: licence (front) and one rear photo with the plate. */
function StepTwoUploads({ data, act }: { data: DriverOverview; act: Act }) {
  const { t } = useApp();
  const has = (k: string) => data.documents.some((d) => d.kind === k && d.status !== 'rejected');
  const upload = (kind: string) => (k: { key: string; url: string }[]) => { if (k[0]) void act(() => api.addDocument({ kind, fileKey: k[0]!.key })); };
  return (
    <div className="doc-grid">
      <div id="doc-card-license_front" className={`card doc ${has('license_front') ? 'hl' : ''}`}>
        <b>{t('st2License')}</b>
        <DocStatus data={data} kind="license_front" />
        <PhotoUpload id="doc-license_front" purpose="document" keys={[]} max={1} accept="image/*,application/pdf" label={has('license_front') ? t('replaceFile') : t('upload')} onChange={upload('license_front')} />
      </div>
      <div id="doc-card-vehicle_rear" className={`card doc ${has('vehicle_rear') ? 'hl' : ''}`}>
        <b>{t('st2Rear')}</b>
        <figure className="example">
          <RearExample />
          <figcaption className="small muted">{t('exampleLabel')} · {t('vehicleRearHow')}</figcaption>
        </figure>
        <DocStatus data={data} kind="vehicle_rear" />
        <PhotoUpload id="doc-vehicle_rear" purpose="document" keys={[]} max={1} accept="image/*" label={has('vehicle_rear') ? t('replaceFile') : t('upload')} onChange={upload('vehicle_rear')} />
      </div>
    </div>
  );
}

/** Example: straight from behind, the licence plate sharp and readable. */
function RearExample() {
  return (
    <svg viewBox="0 0 240 130" role="img" aria-label="Rear view example with plate" className="example-svg">
      <rect x="1" y="1" width="238" height="128" rx="10" fill="var(--chip, #f2f4f3)" stroke="currentColor" strokeOpacity=".25" />
      <line x1="8" y1="112" x2="232" y2="112" stroke="currentColor" strokeOpacity=".35" strokeWidth="2" />
      <path d="M66 22 H174 Q182 22 184 30 L192 58 H48 L56 30 Q58 22 66 22 Z" fill="#cfe6f5" stroke="#17402e" strokeWidth="2" />
      <rect x="40" y="56" width="160" height="44" rx="8" fill="#2f7d5b" stroke="#17402e" strokeWidth="2" />
      <rect x="46" y="64" width="24" height="12" rx="3" fill="#d23b2f" /><rect x="170" y="64" width="24" height="12" rx="3" fill="#d23b2f" />
      <rect x="44" y="100" width="22" height="12" rx="3" fill="#222" /><rect x="174" y="100" width="22" height="12" rx="3" fill="#222" />
      <rect x="90" y="74" width="60" height="22" rx="3" fill="#fff" stroke="#17402e" strokeWidth="1.5" />
      <text x="120" y="90" textAnchor="middle" fontFamily="ui-monospace, monospace" fontWeight="700" fontSize="13" fill="#1a3d8f">ABC 123</text>
      <rect x="84" y="69" width="72" height="32" rx="5" fill="none" stroke="#e8a33d" strokeWidth="3" strokeDasharray="6 4" />
    </svg>
  );
}

/** What was uploaded for this document: a preview (tap to open), when, and the review status. */
function DocStatus({ data, kind }: { data: DriverOverview; kind: string }) {
  const { t, lang } = useApp();
  const doc = data.documents.find((d) => d.kind === kind);
  if (!doc) return null;
  return (
    <div className="doc-uploaded" id={`doc-preview-${kind}`}>
      {doc.url ? (
        <a href={doc.url} target="_blank" rel="noreferrer" className="thumb doc-thumb">
          {doc.pdf ? <span>PDF</span> : <img src={doc.url} alt="" onError={(e) => { (e.target as HTMLImageElement).replaceWith(Object.assign(document.createElement('span'), { textContent: '✓' })); }} />}
        </a>
      ) : null}
      <span className="small stack-tight">
        <Pill tone={doc.status === 'approved' ? 'go' : doc.status === 'pending' ? 'wait' : 'bad'}>{t(doc.status === 'approved' ? 'docApproved' : doc.status === 'pending' ? 'docPending' : 'docRejected')}</Pill>
        {doc.createdAt ? <span className="muted">{t('docUploaded', { date: dayTime(doc.createdAt, lang) })}</span> : null}
        {doc.note ? <span className="muted">{doc.note}</span> : null}
      </span>
    </div>
  );
}

function InsuranceForm({ data, act, invalid }: { data: DriverOverview; act: Act; invalid?: boolean }) {
  const { t } = useApp();
  const f = useFormErrors();
  const [kind, setKind] = useState<(typeof INSURANCE)[number]>('insurance_auto');
  const [file, setFile] = useState<{ key: string; url: string }[]>([]);
  const [insurer, setInsurer] = useState('');
  const [policy, setPolicy] = useState('');
  const [expires, setExpires] = useState('');
  const [coverage, setCoverage] = useState('');
  const [riskAck, setRiskAck] = useState(false);
  const [businessUse, setBusinessUse] = useState(false);
  const needsCoverage = kind === 'insurance_cargo';
  // auto policy: the driver accepts full liability for the goods (personal up to $3,000, commercial up to $50,000); a cargo policy: up to $100,000
  const personal = kind === 'insurance_auto' || kind === 'insurance_commercial';
  const policies = data.documents.filter((d) => d.kind.startsWith('insurance_'));
  // once a policy is saved the form folds away; "Add another policy" opens it again (e.g. a cargo policy to raise the limit)
  const hasPolicy = policies.some((p) => p.status !== 'rejected');
  const [adding, setAdding] = useState(false);
  const showForm = !hasPolicy || adding;
  const labels = { file: t('policyFile'), insurer: t('insurer'), policy: t('policyNumber'), expires: t('expiresOn'), coverage: t('coverage'), riskAck: t('riskAckShort'), businessUse: t('businessUseShort') };
  const today = new Date().toISOString().slice(0, 10);
  const save = async () => {
    const errs: Errors = {
      file: !file[0] ? t('errUploadThis') : '',
      insurer: !insurer.trim() ? t('errRequired') : '',
      policy: !policy.trim() ? t('errRequired') : '',
      expires: !expires ? t('errRequired') : expires <= today ? t('errExpired') : '',
      coverage: needsCoverage && !dollarsToCents(coverage) ? t('errCoverage') : '',
      riskAck: personal && !riskAck ? t('errRiskAck') : '',
      businessUse: personal && !businessUse ? t('errBusinessUse') : '',
    };
    if (!f.check(errs)) return;
    let fieldErr = false;
    const ok = await act(async () => {
      try {
        await api.addDocument({ kind, fileKey: file[0]!.key, insurer, policyNumber: policy, expiresOn: expires, ...(needsCoverage ? { coverageCents: dollarsToCents(coverage) } : {}), ...(personal ? { riskAck: true, businessUse: true } : {}) });
      } catch (e) {
        if (f.fromServer(e, { policy_expired: 'expires', coverage_required: 'coverage', risk_ack_required: 'riskAck', business_use_required: 'businessUse' }, { insurer: 'insurer', policyNumber: 'policy', expiresOn: 'expires', coverageCents: 'coverage', fileKey: 'file' })) { fieldErr = true; return; }
        throw e;
      }
    });
    if (ok && !fieldErr) { setFile([]); setInsurer(''); setPolicy(''); setExpires(''); setCoverage(''); setRiskAck(false); setBusinessUse(false); setAdding(false); }
  };
  return (
    <div className={`card ${hasPolicy ? 'hl' : ''} ${invalid ? 'invalid' : ''}`} id="ins-card">
      <b>{t('insuranceDoc')}</b>
      {invalid ? <span className="small err field-error">{t('errInsuranceMissing')}</span> : null}
      {policies.map((p) => (
        <div key={p.id} className="row between small">
          <span className="row">
            {p.url ? <a href={p.url} target="_blank" rel="noreferrer" className="thumb doc-thumb small-thumb">{p.pdf ? <span>PDF</span> : <img src={p.url} alt="" />}</a> : null}
            <span>{t(`dk_${p.kind}` as 'dk_insurance_auto')} · {p.insurer} · {p.expiresOn}</span>
          </span>
          <Pill tone={p.status === 'approved' ? 'go' : p.status === 'pending' ? 'wait' : 'bad'}>{t(p.status === 'approved' ? 'docApproved' : p.status === 'pending' ? 'docPending' : 'docRejected')}</Pill>
        </div>
      ))}
      {/* auto policies saved before the business-use confirmation: confirm them here */}
      {policies.filter((p) => (p.kind === 'insurance_auto' || p.kind === 'insurance_commercial') && p.status !== 'rejected' && !p.businessUseConfirmedAt).map((p) => (
        <div key={`bu-${p.id}`} className="stack" id={`bu-${p.id}`}>
          <Notice tone="bad">{t('businessUseMissing')}</Notice>
          <Button small id={`bu-confirm-${p.id}`} onClick={() => act(() => api.confirmBusinessUse(p.id))}>{t('confirmBusinessUse')}</Button>
        </div>
      ))}
      {!showForm ? (
        <Button id="ins-add" small onClick={() => setAdding(true)}>{t('addPolicy')}</Button>
      ) : <>
      <p className="small muted">{t('insuranceKindHint')}</p>
      <div className="grid2">
        <Field label={t('docKind')}>
          <select id="ins-kind" value={kind} onChange={(e) => { setKind(e.target.value as typeof kind); f.setErrors({}); }}>
            {INSURANCE.map((k) => <option key={k} value={k}>{t(`dk_${k}`)}</option>)}
          </select>
        </Field>
        <Field name="insurer" error={f.errors.insurer} label={t('insurer')}><input id="ins-insurer" value={insurer} onChange={(e) => { setInsurer(e.target.value); f.clear('insurer'); }} /></Field>
        <Field name="policy" error={f.errors.policy} label={t('policyNumber')}><input id="ins-policy" value={policy} onChange={(e) => { setPolicy(e.target.value); f.clear('policy'); }} /></Field>
        <Field name="expires" error={f.errors.expires} label={t('expiresOn')}><input id="ins-expires" type="date" value={expires} onChange={(e) => { setExpires(e.target.value); f.clear('expires'); }} /></Field>
        {needsCoverage ? <Field name="coverage" error={f.errors.coverage} label={t('coverage')}><input id="ins-coverage" inputMode="numeric" value={coverage} onChange={(e) => { setCoverage(e.target.value); f.clear('coverage'); }} /></Field> : null}
      </div>
      {personal ? (
        <>
          <Notice>{t('personalPolicyNote')}</Notice>
          <Check id="ins-business-use" name="businessUse" error={f.errors.businessUse} checked={businessUse} onChange={(v) => { setBusinessUse(v); f.clear('businessUse'); }}>{t('businessUse')}</Check>
          <Check id="ins-risk-ack" name="riskAck" error={f.errors.riskAck} checked={riskAck} onChange={(v) => { setRiskAck(v); f.clear('riskAck'); }}>{t('riskAck')}</Check>
        </>
      ) : null}
      <PhotoUpload id="ins-file" name="file" invalid={f.errors.file} purpose="document" keys={file} onChange={(k) => { setFile(k); f.clear('file'); }} max={1} accept="image/*,application/pdf" label={t('upload')} />
      <ErrorSummary errors={f.errors} labels={labels} />
      <div className="row">
        <Button kind="primary" id="ins-save" onClick={save}>{t('save')}</Button>
        {hasPolicy ? <Button id="ins-cancel" onClick={() => { setAdding(false); f.setErrors({}); }}>{t('cancel')}</Button> : null}
      </div>
      </>}
    </div>
  );
}
