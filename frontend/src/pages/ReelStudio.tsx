// BR-010, FR-SOC-01, FR-APPR-01, RULE-01/04/05
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type Reel } from '../services/apiClient';
import { Link } from 'react-router-dom';
import './ReelStudio.css';
import { CampaignReview } from './CampaignReview';

const offset = 330 * 60000;
const istInput = (ms: number) => new Date(ms + offset).toISOString().slice(0, 16);
const istDisplay = (date: string) => new Date(date).toLocaleString('en-IN', {
  timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short',
}) + ' IST';
function future(value: string) {
  const date = new Date(value + ':00+05:30');
  if (!(date.getTime() > Date.now())) throw Error('Choose a future time in IST.');
  return date.toISOString();
}
const describe = (err: unknown) => err instanceof Error ? err.message : 'Please try again.';

function Preview({ reel, canApprove, canEdit, busy, change }: {
  reel: Reel; canApprove: boolean; canEdit: boolean; busy: boolean;
  change: (action: 'approve' | 'cancel' | 'reschedule', date?: string) => void;
}) {
  const [url, setUrl] = useState('');
  const [seen, setSeen] = useState(false);
  const [error, setError] = useState('');
  const [date, setDate] = useState(istInput(Date.parse(reel.scheduledAt)));
  const auto=reel.mode==='AUTO';
  const editable = !auto && ['READY', 'QUEUED'].includes(reel.status);
  useEffect(() => {
    if (auto && reel.status!=='QUEUED') return;
    if (['PROCESSING', 'RENDERING', 'CANCELLED', 'FAILED'].includes(reel.status)) return;
    const controller = new AbortController();
    let src = '';
    api.reelMedia(reel.id, controller.signal).then(blob => {
      if (controller.signal.aborted) return;
      src = URL.createObjectURL(blob);
      setUrl(src);
    }).catch(err => { if (!controller.signal.aborted) setError(describe(err)); });
    return () => { controller.abort(); if (src) URL.revokeObjectURL(src); };
  }, [reel.id, reel.status,auto]);
  function failed() { setSeen(false); setError('Media preview unavailable.'); }
  return <article>
    <div className="rs-review">
      <div className="rs-media" data-kind={reel.kind}>
        {url ? reel.kind === 'VIDEO'
          ? <video controls playsInline src={url} onEnded={() => setSeen(true)} onError={failed} />
          : <img src={url} alt="Instagram post preview" onLoad={() => setSeen(true)} onError={failed} />
          : <span>{error || (['PROCESSING','RENDERING'].includes(reel.status) ? 'Rendering…' : editable ? 'Loading preview…' : reel.status)}</span>}
      </div>
      <div className="space-y-3 min-w-0">
        <b>@trycorane</b>
        <p>{istDisplay(reel.scheduledAt)}</p>
        <p className="whitespace-pre-wrap">{reel.caption}</p>
        {reel.error && <p role="alert">{reel.error}</p>}
        {reel.permalink?.startsWith('https://') && <a href={reel.permalink} target="_blank" rel="noreferrer" className="underline">View post</a>}
        {reel.status === 'READY' && (canApprove ? <>
          {!seen && <p>{reel.kind === 'VIDEO' ? 'Play the video to the end before approval.' : 'Load the photo before approval.'}</p>}
          <button className="primary" disabled={busy || !seen || !!error || Date.parse(reel.scheduledAt) <= Date.now()} onClick={() => change('approve')}>
            {reel.dryRun ? 'Approve simulation' : 'Approve for publishing'}
          </button>
        </> : <p>Waiting for an approver.</p>)}
      </div>
    </div>
    {canEdit && editable && <>
      <label>Change time (IST)
        <input type="datetime-local" value={date} onChange={e => setDate(e.target.value)} />
      </label>
      <small>Rescheduling requires fresh approval.</small>
      <div className="flex gap-2 flex-wrap">
        <button disabled={busy || !date} onClick={() => change('reschedule', date)}>Reschedule</button>
        <button disabled={busy} onClick={() => change('cancel')}>Cancel post</button>
      </div>
    </>}
    {canEdit && (['PROCESSING','RENDERING'].includes(reel.status)||(auto&&reel.status==='QUEUED')) &&
      <button disabled={busy} onClick={() => change('cancel')}>Cancel post</button>}
  </article>;
}

export function ReelStudio({calendar}: {calendar: boolean}) {
  const [data, setData] = useState<Awaited<ReturnType<typeof api.listReels>>>();
  const [error, setError] = useState('');
  const [review,setReview] = useState(false);
  const panels = useRef<HTMLDivElement>(null);
  const alert = useRef<HTMLParagraphElement>(null);
  useEffect(()=>{
    if(error) alert.current?.scrollIntoView({block:'nearest'});
  },[error]);
  const [selected, select] = useState(() => window.matchMedia('(max-width: 767px)').matches ? '-' : '');
  const [template, setTemplate] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [forbidden, setForbidden] = useState(false);
  const seq = useRef(0);
  const reload = useCallback(async () => {
    const token = ++seq.current;
    try {
      const result = await api.listReels();
      if (token === seq.current) { setData(result); setLoadError(''); setForbidden(false); }
    } catch (err) {
      if (token === seq.current) {
        setLoadError(describe(err));
        if ((err as {status?:number})?.status === 403) { setForbidden(true); setData(undefined); }
      }
    }
  }, []);
  const items = data?.items || [];
  const active = items.some(r => ['PROCESSING','CREATING','WAITING','CONFIRMING','RENDERING','PUBLISHING','QUEUED'].includes(r.status));
  useEffect(() => {
    reload();
    const timer = window.setInterval(reload, active ? 5000 : 30000);
    return () => { ++seq.current; clearInterval(timer); };
  }, [reload, active]);
  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError('');
    try { await work(); } catch (err) { setError(describe(err)); }
    finally { await reload(); setBusy(false); }
  }
  const records = calendar ? [...items].sort((a,b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt)) : items;
  if (calendar) {
    if (!data || forbidden || !records.length) return null;
    return <section className="space-y-3 rounded-xl border border-[#dce5dc] dark:border-[#26332a] p-4">
      <h3 className="font-semibold">Instagram · @trycorane</h3>
      {records.map(r => <div key={r.id} className="flex flex-col sm:flex-row gap-2 text-sm border-b pb-3">
        <time dateTime={r.scheduledAt}>{istDisplay(r.scheduledAt)}</time>
        <span className="min-w-0 break-words sm:flex-1 sm:truncate">{r.caption}</span>
        <b>{r.status.replace('_',' ')} {r.dryRun && '· DRY RUN'}</b>
      </div>)}
      <Link className="inline-flex items-center min-h-[44px] underline" to="/social?tab=studio">Open Reel Studio</Link>
    </section>;
  }
  return <section className="rs" data-panel={review?"review":"create"}>
    <div className="flex flex-wrap items-center gap-3 justify-between">
      <strong>GrowthPilot</strong>
      <span className="rs-label">TRYCORANE / INSTAGRAM</span>
      {data && <b className="rs-badge">{data.dryRun ? 'DRY RUN' : 'LIVE'}</b>}
    </div>
    <div className="flex flex-wrap items-center gap-4 justify-between">
      <h2>{calendar ? 'Instagram calendar' : 'Reel Studio'}<span>.</span></h2>
      <div className="rs-counts flex flex-wrap items-center gap-4">
        <span>Queued <b>{items.filter(r => r.status === 'QUEUED').length}</b></span>
        {data?.dryRun ? <span>Simulated <b>{items.filter(r => r.status === 'SIMULATED').length}</b></span> :
          <span>Published <b>{items.filter(r => r.status === 'PUBLISHED').length}</b></span>}
        <button disabled={busy} onClick={reload}>Refresh</button>
      </div>
    </div>
    {data?.dryRun && <p>Dry run is on. Approved posts are simulated at the scheduled time.</p>}
    {data?.automation && <CampaignReview />}
    {data?.automation && <section className="rounded-[20px] border border-[#343640] bg-[#191B22] p-4 flex flex-wrap items-center justify-between gap-3">
      <div className="space-y-1 min-w-0">
        <strong>Automatic Reels · <span style={{color:data.automation.enabled&&!data.dryRun?'#99E1B5':'#B8BBC8'}}>{data.automation.enabled&&!data.dryRun?'On':'Paused'}</span></strong>
        <p>26s Reels · Local marketing and website demos alternate every 30 minutes</p>
        <p>48 slots daily · Every hour at :00 and :30 IST · @trycorane</p>
        <small>Automatic post history covers the last 7 days.</small>
        <p>GrowthPilot combines recorded Hindi narration, music and demo scenes with service-specific captions. Each slot publishes without individual approval.</p>
        {data.automation.next && !data.dryRun && <p>Next slot · {istDisplay(data.automation.next)}</p>}
        <small>Pause cancels upcoming automatic posts. Manual schedules stay unchanged. Publishing already in progress may finish.</small>
      </div>
      <button disabled={busy || (!data.automation.enabled && data.dryRun)} className={data.automation.enabled?'':'primary'}
        onClick={()=>{const enabled=!data.automation?.enabled;
          if(enabled&&!window.confirm('Automatically publish up to 48 Reels daily to @trycorane, including overnight?'))return;
          void run(async()=>{await api.setReelAutomation(enabled);});
        }}>{data.automation.enabled?'Pause automation':'Start automation'}</button>
    </section>}
    {data && !data.dryRun && <p>After approval, LIVE posts publish to @trycorane at the selected IST time, even with this tab closed. Allow a few minutes for processing. DRY RUN posts stay simulated.</p>}
    {(error || loadError) && <p ref={alert} role="alert">{error || loadError}</p>}
    {data?.canCreate && <div className="rs-switch" ref={panels}>
      <button aria-pressed={!review} type="button" onClick={()=>{setReview(false);panels.current?.closest('.rs')?.querySelector('video')?.pause()}}>Create</button>
      <button aria-pressed={review} type="button" onClick={()=>{if(selected==='-') select(''); setReview(true)}}>Review ({records.length})</button>
    </div>}
    <div className={calendar || !data?.canCreate ? '' : 'rs-grid'}>
      {!calendar && data?.canCreate && <form onSubmit={e => {
        e.preventDefault();
        const form = e.currentTarget;
        run(async () => {
          const body = new FormData(form);
          body.set('mode', template ? 'TEMPLATE' : 'IMPORT');
          body.set('scheduledAt', future(String(body.get('scheduledAt'))));
          const file = body.get('file') as File;
          if (!file.name) body.delete('file');
          else {
            const video = file.type === 'video/mp4';
            if (!(video && !template) && !['image/jpeg','image/png'].includes(file.type)) throw Error('Choose a supported media format.');
            if (file.size > (video ? 64 : 10) * 1024 * 1024) throw Error('File exceeds the upload limit.');
          }
          const draft = await api.createReel(body);
          form.reset();
          select(draft.id);
          setReview(true);
          requestAnimationFrame(()=>panels.current?.scrollIntoView({block:'start'}));
        });
      }}>
        <h3>01 / CREATE</h3>
        <div className="rs-modes flex gap-2 flex-wrap">
          <button type="button" aria-pressed={template} onClick={() => setTemplate(true)}>12s template</button>
          <button type="button" aria-pressed={!template} onClick={() => setTemplate(false)}>Import media</button>
        </div>
        {template && <>
          <p>Make a silent 12-second Reel with three lines of text.</p>
          <label>Hook<input name="hook" maxLength={48} required placeholder="What catches their eye?" /></label>
          <label>Message<textarea name="message" maxLength={100} required rows={3} /></label>
          <label>Call to action<input name="cta" maxLength={36} required placeholder="Explore the collection" /></label>
        </>}
        <label>{template ? 'Optional background photo' : 'Finished photo or video'}
          <input key={String(template)} name="file" type="file" accept={template ? 'image/jpeg,image/png' : 'image/jpeg,image/png,video/mp4'} required={!template} />
          <small>JPEG or PNG up to 10 MB{!template && ' · H.264 MP4 up to 64 MB, 3–90 seconds'}. Minimum 320 px per side.</small>
        </label>
        <label>Caption<textarea rows={3} name="caption" maxLength={2200} required /></label>
        <label>Schedule (IST)<input type="datetime-local" name="scheduledAt" required min={istInput(Date.now())} /></label>
        <button className="primary w-full" disabled={busy || !data || !!loadError}>{busy ? 'Working…' : 'Create preview'}</button>
      </form>}
      <div className="rs-card">
        <h3>{calendar ? 'INSTAGRAM / IST' : '02 / REVIEW & SCHEDULE'}</h3>
        {!records.length && <p>{loadError ? 'Unable to load posts.' : !data ? 'Loading…' : calendar ? 'No Instagram posts.' : 'Create a preview to review the media, caption and posting time here.'}</p>}
        {records.map((r,index) => {
          const open = selected ? selected === r.id : !calendar && index === 0;
          return <div key={r.id}>
            <button className="rs-row" aria-expanded={open} onClick={() => select(open ? '-' : r.id)}>
              <span className="min-w-0"><time dateTime={r.scheduledAt}>{istDisplay(r.scheduledAt)}</time><span className="block truncate">{r.caption}</span></span>
              <span className="shrink-0 text-right"><b>{r.status.replace('_',' ')}</b><br/>{r.dryRun ? 'DRY RUN' : r.mode==='AUTO'?'AUTO · LIVE':'LIVE'}</span>
            </button>
            {open && <Preview key={r.id + ':' + r.revision + r.status} reel={r}
              canEdit={!!data?.canCreate}
              canApprove={!!data?.canApprove && (r.authorId !== data.userId || data.ownerId === data.userId)} busy={busy || !!loadError}
              change={(action, date) => run(async () => { await api.changeReel(r, action, date ? future(date) : undefined); })} />}
          </div>;
        })}
      </div>
    </div>
  </section>;
}
