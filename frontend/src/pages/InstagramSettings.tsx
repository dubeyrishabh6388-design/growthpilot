import { useEffect, useState } from 'react';
import { Instagram, LockKeyhole, PlugZap, CheckCircle2 } from 'lucide-react';
import { api } from '../services/apiClient';

type Check = Awaited<ReturnType<typeof api.testInstagram>>;

function ConnectionResult({check}:{check:Check}) {
  const accounts = {
    connected:'Connected to @trycorane',
    invalid:'Token rejected or expired. Replace the saved token.',
    denied:'Access denied. Check the system user’s Instagram and Page assignments.',
    mismatch:'Account mismatch. Fetch the ID for @trycorane and save again.',
    unavailable:'Could not verify the account. Try again later.'
  };
  const permissions = {
    granted:'Granted',
    missing:'Not granted. Add instagram_content_publish in Meta and replace the token.',
    unknown:'Unconfirmed. Meta did not return a complete permission list.',
    unchecked:'Not checked'
  };
  const limits = {
    available:'Publishing quota available.',
    exhausted:'Publishing quota reached. Wait for it to reset.',
    readable:'Publishing usage visible. Remaining quota unknown.',
    unknown:'Could not verify publishing quota.'
  };
  return <div className="space-y-2 p-3 rounded-xl border border-slate-300 dark:border-slate-600">
    <p className={check.account==='connected'?'font-bold text-emerald-800 dark:text-emerald-300':'font-semibold'}>{accounts[check.account]}</p>
    <p>Posting permission · <strong>{permissions[check.permission]}</strong></p>
    {check.account==='connected' && <p>{limits[check.limit]}</p>}
    <p className="text-xs">Last checked {new Date(check.checkedAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})} IST · No post created.</p>
  </div>;
}

export function InstagramSettings({onConnected}:{onConnected:(value:boolean)=>void}) {
  const [editing,setEditing] = useState(false);
  const [config,setConfig] = useState<Awaited<ReturnType<typeof api.reelInstagram>>>();
  const [check,setCheck] = useState<Check>();
  const [testing,setTesting] = useState(false);
  const [testError,setTestError] = useState('');
  const [manual,setManual] = useState(false);
  const [found,setFound] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  useEffect(()=>{onConnected(check?.account==='connected')},[check,onConnected]);
  useEffect(()=>{
    let active=true;
    api.reelInstagram().then(data=>{if(active){setConfig(data); setCheck(data.lastCheck ?? undefined)}}).catch(err=>{
      if(active && err.status!==403) setError('Instagram settings unavailable. Refresh this page to retry.');
    });
    return ()=>{active=false};
  },[]);
  if(!config) return error ? <p role="alert">{error}</p> : null;
  const input = 'mt-2 block w-full min-w-0 rounded-xl border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2.5 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-500';
  return <section id="instagram" aria-labelledby="instagram-title" className="rounded-2xl border border-[#dce5dc] dark:border-[#26332a] bg-white dark:bg-[#141c18] p-5 space-y-4 text-sm">
    <div className="flex flex-wrap items-center gap-3">
      <Instagram aria-hidden className="text-orange-500"/>
      <h2 id="instagram-title" className="font-bold text-lg">Instagram · Reel Studio</h2>
      <span className="rounded-full bg-orange-500/10 text-orange-700 dark:text-orange-300 px-3 py-1 text-xs font-bold">{config.dryRun?'DRY RUN':'LIVE'}</span>
    </div>
    {config.accountId ? <div className="flex flex-wrap gap-3 items-center justify-between">
      <div><p className="text-base font-bold">@trycorane</p><p className="text-sm">Instagram ID · {config.accountId}</p></div>
      <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 text-emerald-800 dark:text-emerald-300 px-3 py-1.5 font-semibold"><CheckCircle2 size={16}/> Token saved</span>
    </div> : <p>@trycorane · Save a token to test your connection.</p>}
    {notice && !found && <p role="status" className="font-semibold">{notice}</p>}
    {config.accountId && !check && !testing && !testError && <p>Connection not checked yet. Tap Test Connection to verify access and posting permission.</p>}
    <div className="flex flex-wrap items-center gap-3">
    <button type="button" disabled={!config.accountId || !config.available || busy || testing}
      className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-orange-600 text-orange-800 dark:text-orange-300 px-4 py-2.5 font-semibold disabled:opacity-60"
      onClick={async()=>{
        setTesting(true); setTestError(''); setCheck(undefined); setNotice('');
        try { setCheck(await api.testInstagram()); }
        catch { setTestError('Unable to test the saved token. Refresh and try again.'); }
        finally { setTesting(false); }
      }}>
      <PlugZap size={17} aria-hidden="true"/>{testing?'Checking…':'Test Connection'}
    </button>
    {config.accountId && config.dryRun && <button type="button" className="underline underline-offset-4 px-2" disabled={busy || testing}
      onClick={()=>{setEditing(!editing); setFound(''); setManual(false); setNotice(''); setError('')}}>
      {editing?'Cancel replacement':'Change token'}
    </button>}
    </div>
    <div role="status" aria-live="polite" className="empty:hidden">
      {testing && <p>Checking the saved account and posting permission with Meta…</p>}
      {testError && <p>{testError}</p>}
      {check && <ConnectionResult check={check}/>}
    </div>
    {config.accountId && <p className="text-xs">Test Connection only reads Meta account details. {config.dryRun?'DRY RUN is on. No posts will be published.':''}</p>}
    {!config.available ? <p role="alert">The server vault is unavailable.</p> : !config.dryRun ?
      <p>Credential changes are disabled during live publishing.</p> :
      config.accountId && !editing ? null : <form autoComplete="off" className="space-y-4" onSubmit={async e=>{
        e.preventDefault();
        if(busy || testing) return;
        const form=e.currentTarget;
        const fields=new FormData(form);
        const token=String(fields.get('instagramToken')).trim();
        const lookup=!manual && !found;
        setBusy(true); setError(''); setNotice('');
        try {
          if(lookup){
            const match=await api.lookupInstagram(token);
            setFound(match.accountId);
            setNotice('Found @trycorane. Review the ID and save to keep this token.');
            return;
          }
          const data=await api.reelInstagram({accountId:found || String(fields.get('accountId')).trim(),token});
          (form.elements.namedItem('instagramToken') as HTMLInputElement).value='';
          setFound('');
          setManual(false);
          setCheck(undefined); setTestError('');
          requestAnimationFrame(()=>document.getElementById('instagram')?.scrollIntoView({block:'start'}));
          setEditing(false);
          setConfig(data);
          setNotice('Token saved securely. Publishing remains off.');
        } catch (err: any) {
          if(lookup){
            setError([400,422].includes(err.status) ? err.message : 'Could not fetch the Instagram ID. Please try again.');
            return;
          }
          setError('Could not save credentials. Check the account ID and token, then try again.');
        } finally {
          setBusy(false);
        }
      }}>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="font-semibold">Meta system-user access token
            <input className={input} autoCapitalize="none" autoCorrect="off" name="instagramToken" onChange={()=>{setFound('');setError('');setNotice('')}} type="password" autoComplete="new-password" required minLength={20} maxLength={4096} spellCheck={false} disabled={busy || testing} placeholder={config.accountId?'Paste a replacement token':'Paste your token here'}/>
          </label>
          {(found || manual) && <label className="font-semibold">Instagram Business Account ID
            <input key={manual?'manual':'auto'} className={input} name="accountId" required inputMode="numeric" pattern="[1-9][0-9]{4,24}" readOnly={!manual} defaultValue={found || config.accountId || ''} placeholder="Numeric Instagram ID" disabled={busy || testing}/>
          </label>}
        </div>
        {found && <p role="status">{notice}</p>}
        {manual && <p className="text-xs leading-5">From your successful Instagram API request, use the number before <code>/media</code> or <code>/media_publish</code> in the URL. The response ID identifies the post or container.</p>}
        <p className="text-xs leading-5">{manual || found
          ? 'Saving encrypts the token on the server. Nothing will be published.'
          : 'Checks linked Pages, assigned Instagram accounts and business accounts for @trycorane. Meta reads only. Nothing is saved until you confirm.'}</p>
        <div className="grid gap-2 sm:flex sm:flex-wrap sm:gap-3 sm:items-center">
        <button disabled={busy || testing} className="flex items-center justify-center gap-2 rounded-xl sm:rounded-full bg-orange-700 hover:bg-orange-800 px-5 py-2.5 text-white font-semibold disabled:opacity-60 focus-visible:outline-offset-4"><LockKeyhole size={16}/>{!manual && !found ? (busy?'Looking up…':'Fetch Instagram ID') : (busy?'Saving…':config.accountId?'Replace token':'Save token')}</button>
          <button type="button" disabled={busy || testing} className="underline underline-offset-4 text-sm" onClick={()=>{
            setManual(!manual); setFound(''); setNotice(''); setError('');
          }}>{manual?'Use automatic lookup':'Enter ID manually'}</button>
        </div>

        {error && <div role="alert" className="space-y-2"><p className="text-red-600 dark:text-red-300">{error}</p>
          {!manual && !found && <a className="inline-flex items-center underline" href="https://business.facebook.com/settings/" target="_blank" rel="noreferrer">Open Meta Business Settings</a>}
        </div>}
      </form>}
  </section>;
}
