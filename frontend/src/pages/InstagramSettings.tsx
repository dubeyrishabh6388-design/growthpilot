import { useEffect, useState } from 'react';
import { Instagram, LockKeyhole } from 'lucide-react';
import { api } from '../services/apiClient';

export function InstagramSettings() {
  const [config,setConfig] = useState<Awaited<ReturnType<typeof api.reelInstagram>>>();
  const [manual,setManual] = useState(false);
  const [found,setFound] = useState('');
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
  const input = 'mt-2 block w-full min-w-0 rounded-xl border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2.5 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-500';
  return <section id="instagram" aria-labelledby="instagram-title" className="rounded-2xl border border-[#dce5dc] dark:border-[#26332a] bg-white dark:bg-[#141c18] p-5 space-y-4 text-sm">
    <div className="flex flex-wrap items-center gap-3">
      <Instagram aria-hidden className="text-orange-500"/>
      <h2 id="instagram-title" className="font-bold text-lg">Instagram · Reel Studio</h2>
      <span className="rounded-full bg-orange-500/10 text-orange-700 dark:text-orange-300 px-3 py-1 text-xs font-bold">{config.dryRun?'DRY RUN':'LIVE'}</span>
    </div>
    <p>@trycorane · {config.accountId?'Saved · publishing permissions unverified':'No token saved in this vault'}</p>
    {!config.available ? <p role="alert">The server vault is unavailable.</p> : !config.dryRun ?
      <p>Credential changes are disabled during live publishing.</p> :
      <form autoComplete="off" className="space-y-4" onSubmit={async e=>{
        e.preventDefault();
        if(busy) return;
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
            <input className={input} autoCapitalize="none" autoCorrect="off" name="instagramToken" onChange={()=>{setFound('');setError('');setNotice('')}} type="password" autoComplete="new-password" required minLength={20} maxLength={4096} spellCheck={false} disabled={busy} placeholder={config.accountId?'Paste a replacement token':'Paste your token here'}/>
          </label>
          {(found || manual) && <label className="font-semibold">Instagram Business Account ID
            <input key={manual?'manual':'auto'} className={input} name="accountId" required inputMode="numeric" pattern="[1-9][0-9]{4,24}" readOnly={!manual} defaultValue={found || config.accountId || ''} placeholder="Numeric Instagram ID" disabled={busy}/>
          </label>}
        </div>
        <p className="text-xs leading-5">{manual || found
          ? 'Saving encrypts the token on the server. Nothing will be published.'
          : 'Fetch Instagram ID sends your token to Meta for a read-only lookup of @trycorane. Nothing is saved until you confirm.'}</p>
        <div className="grid gap-2 sm:flex sm:flex-wrap sm:gap-3 sm:items-center">
        <button disabled={busy} className="flex items-center justify-center gap-2 rounded-xl sm:rounded-full bg-orange-700 hover:bg-orange-800 px-5 py-2.5 text-white font-semibold disabled:opacity-60 focus-visible:outline-offset-4"><LockKeyhole size={16}/>{!manual && !found ? (busy?'Looking up…':'Fetch Instagram ID') : (busy?'Saving…':config.accountId?'Replace token':'Save token')}</button>
          <button type="button" disabled={busy} className="underline underline-offset-4 text-sm" onClick={()=>{
            setManual(!manual); setFound(''); setNotice(''); setError('');
          }}>{manual?'Use automatic lookup':'Enter ID manually'}</button>
        </div>
        <p role="status" className="empty:hidden">{notice}</p>
        {error && <p role="alert" className="text-red-600 dark:text-red-300">{error}</p>}
      </form>}
  </section>;
}
