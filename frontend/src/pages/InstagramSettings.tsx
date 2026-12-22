import { useEffect, useState } from 'react';
import { Instagram, LockKeyhole } from 'lucide-react';
import { api } from '../services/apiClient';

export function InstagramSettings() {
  const [config,setConfig] = useState<Awaited<ReturnType<typeof api.reelInstagram>>>();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  useEffect(()=>{
    let active=true;
    api.reelInstagram().then(data=>{if(active) setConfig(data)}).catch(err=>{
      if(active && err.status!==403) setError('Instagram settings unavailable. Refresh this page to retry.');
    });
    return ()=>{active=false};
  },[]);
  if(!config) return error ? <p role="alert">{error}</p> : null;
  const input = 'mt-2 block w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2.5 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-500';
  return <section id="instagram" aria-labelledby="instagram-title" className="rounded-2xl border border-[#dce5dc] dark:border-[#26332a] bg-white dark:bg-[#141c18] p-5 space-y-4 text-sm">
    <div className="flex flex-wrap items-center gap-3">
      <Instagram aria-hidden className="text-orange-500"/>
      <h2 id="instagram-title" className="font-bold text-lg">Instagram · Reel Studio</h2>
      <span className="rounded-full bg-orange-500/10 text-orange-700 dark:text-orange-300 px-3 py-1 text-xs font-bold">{config.dryRun?'DRY RUN':'LIVE'}</span>
    </div>
    <p>@trycorane · {config.accountId?'Saved · unverified':'No token saved in this vault'}</p>
    {!config.available ? <p role="alert">The server vault is unavailable.</p> : !config.dryRun ?
      <p>Credential changes are disabled during live publishing.</p> :
      <form autoComplete="off" className="space-y-4" onSubmit={async e=>{
        e.preventDefault();
        if(busy) return;
        const form=e.currentTarget;
        const fields=new FormData(form);
        setBusy(true); setError(''); setNotice('');
        try {
          const data=await api.reelInstagram({accountId:String(fields.get('accountId')).trim(),token:String(fields.get('instagramToken')).trim()});
          setConfig(data);
          setNotice('Token saved securely. No request was sent to Instagram.');
        } catch {
          setError('Could not save credentials. Check the account ID and token, then try again.');
        } finally {
          (form.elements.namedItem('instagramToken') as HTMLInputElement).value='';
          setBusy(false);
        }
      }}>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="font-semibold">Instagram Business Account ID
            <input className={input} name="accountId" required inputMode="numeric" pattern="[1-9][0-9]{4,24}" defaultValue={config.accountId??''} placeholder="Numeric Instagram ID" disabled={busy}/>
          </label>
          <label className="font-semibold">Meta system-user access token
            <input className={input} name="instagramToken" type="password" autoComplete="new-password" required minLength={20} maxLength={4096} spellCheck={false} disabled={busy} placeholder={config.accountId?'Paste a replacement token':'Paste your token here'}/>
          </label>
        </div>
        <p className="text-xs leading-5">Use the Instagram ID from your Unified Login setup. Saving encrypts the token on the server. It does not verify permissions or publish anything.</p>
        <button disabled={busy} className="flex items-center justify-center gap-2 rounded-full bg-orange-700 hover:bg-orange-800 px-5 py-2.5 text-white font-semibold disabled:opacity-60 focus-visible:outline-offset-4"><LockKeyhole size={16}/>{busy?'Saving…':config.accountId?'Replace token':'Save token'}</button>
        <p role="status">{notice}</p>
        {error && <p role="alert" className="text-red-600 dark:text-red-300">{error}</p>}
      </form>}
  </section>;
}
