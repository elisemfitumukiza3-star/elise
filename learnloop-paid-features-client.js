
/* LearnLoop paid feature requests + LearnLoop Verified requester-side add-on.
   Include after the portal's Supabase client and add:
   <div id="learnloopPaidFeatures" data-requester-type="school|teacher|student"></div>
*/
window.initLearnLoopPaidFeatures = (mountArg, requesterTypeArg) => {
  const mount = typeof mountArg === 'string' ? document.querySelector(mountArg) : mountArg;
  const db = window.learnLoopPortalSupabase || window.learnLoopSupabase || window.supabase;
  if (!mount || !db) return;
  const requesterType = requesterTypeArg || mount.dataset.requesterType;
  if (!['school', 'teacher', 'student'].includes(requesterType)) return;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  mount.innerHTML = `
    <section class="ll-paid-features-card">
      <h2>Upgrade your LearnLoop workspace</h2>
      <p>Request additional paid features for this account. Features are enabled only after payment is confirmed and the request is approved.</p>
      <form id="llPaidUpgradeForm">
        <div id="llPaidFeatureChoices">Loading available features…</div>
        <label>Account or institution name<input name="requester_name" maxlength="160" placeholder="School, teacher or learner name"></label>
        <label>What would you like to improve?<textarea name="details" maxlength="1200" rows="3"></textarea></label>
        <button type="submit">Submit upgrade request</button>
      </form>
      <hr>
      <h2>Apply for LearnLoop Verified</h2>
      <p>LearnLoop Verified confirms that your account has passed the platform's identity review. It does not guarantee immunity from account compromise.</p>
      <form id="llVerifiedApplyForm">
        <label>Full name<input name="applicant_name" required maxlength="160"></label>
        <label>Preferred identity-check method<input name="identity_method" maxlength="120" placeholder="For example: official school or professional documentation"></label>
        <button type="submit">Submit verification application</button>
      </form>
      <p id="llPaidFeatureMessage" role="status" aria-live="polite"></p>
      <div id="llPaidFeatureStatus"></div>
    </section>`;
  const style = document.createElement('style');
  style.id = 'll-paid-features-style';
  if (!document.getElementById(style.id)) style.textContent = `#learnloopPaidFeatures .ll-paid-features-card{background:var(--card-bg,#17243a);color:var(--text-color,#eef2f8);border:1px solid var(--border-color,#34445f);border-radius:14px;padding:18px;display:grid;gap:12px}#learnloopPaidFeatures form{display:grid;gap:10px}#learnloopPaidFeatures label{display:grid;gap:5px;font-size:13px}#learnloopPaidFeatures input,#learnloopPaidFeatures textarea{padding:10px;border:1px solid var(--border-color,#40516d);border-radius:8px;background:var(--input-bg,#101d31);color:inherit;font:inherit}#learnloopPaidFeatures button{justify-self:start;padding:10px 15px;border:0;border-radius:8px;background:#5548e8;color:#fff;font-weight:700;cursor:pointer}#learnloopPaidFeatures .ll-feature-choice{display:flex;gap:9px;align-items:flex-start;padding:9px;border:1px solid var(--border-color,#34445f);border-radius:8px;margin:7px 0}#learnloopPaidFeatures .ll-feature-choice input{margin-top:3px}#learnloopPaidFeatures .ll-paid-status{padding:10px;border:1px solid var(--border-color,#34445f);border-radius:8px;margin-top:8px;font-size:13px}`;
  if (!document.getElementById(style.id)) document.head.appendChild(style);
  const msg = (text, bad=false) => { const el=mount.querySelector('#llPaidFeatureMessage'); if(el){el.textContent=text;el.style.color=bad?'#ff9b9b':'#69d6a0';} };
  const load = async () => {
    const {data:{user},error:userError}=await db.auth.getUser();
    if(userError||!user){msg('Please sign in to submit an upgrade request.',true);return;}
    const [catalog,requests,verified,entitlements,badge]=await Promise.all([
      db.from('committee_upgrade_catalog').select('feature_code,title,description,price_amount,currency').eq('is_active',true).order('title'),
      db.from('committee_upgrade_requests').select('id,requested_features,status,payment_status,created_at').eq('requester_user_id',user.id).order('created_at',{ascending:false}),
      db.from('committee_verified_applications').select('id,status,payment_status,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(3),
      db.from('committee_feature_entitlements').select('feature_code,active,expires_at').eq('user_id',user.id).eq('active',true),
      db.from('learnloop_verified_badges').select('active,verified_at').eq('user_id',user.id).maybeSingle()
    ]);
    for(const r of [catalog,requests,verified,entitlements,badge]) if(r.error){msg(r.error.message,true);return;}
    mount.querySelector('#llPaidFeatureChoices').innerHTML=(catalog.data||[]).map(f=>`<label class="ll-feature-choice"><input type="checkbox" name="features" value="${esc(f.feature_code)}"><span><b>${esc(f.title)}</b><br><small>${esc(f.description||'')}</small><br><small>${f.price_amount==null?'Price to be announced':`${esc(f.currency)} ${Number(f.price_amount).toLocaleString()}`}</small></span></label>`).join('')||'No upgrade features are currently available.';
    const status=mount.querySelector('#llPaidFeatureStatus');
    status.innerHTML=`<h3>Your current upgrades</h3>${(entitlements.data||[]).map(x=>`<div class="ll-paid-status">${esc(x.feature_code)} · Active${x.expires_at?` until ${esc(x.expires_at)}`:''}</div>`).join('')||'<p>No paid feature upgrades are active.</p>'}<h3>Upgrade requests</h3>${(requests.data||[]).map(x=>`<div class="ll-paid-status">${esc((x.requested_features||[]).join(', '))} · ${esc(x.status)} · Payment: ${esc(x.payment_status)}</div>`).join('')||'<p>No upgrade requests submitted.</p>'}<h3>LearnLoop Verified</h3><div class="ll-paid-status">${badge.data?.active?'Verified account':'Not verified'}${badge.data?.verified_at?` · Verified ${esc(badge.data.verified_at)}`:''}</div>${(verified.data||[]).map(x=>`<div class="ll-paid-status">Application: ${esc(x.status)} · Payment: ${esc(x.payment_status)}</div>`).join('')}`;
  };
  mount.querySelector('#llPaidUpgradeForm').addEventListener('submit',async e=>{
    e.preventDefault();const features=[...mount.querySelectorAll('input[name="features"]:checked')].map(x=>x.value);
    if(!features.length){msg('Select at least one feature.',true);return;}
    const formData=new FormData(e.currentTarget);const details=formData.get('details');msg('Submitting request…');
    const {data:{user}}=await db.auth.getUser();
    const requesterName = String(formData.get('requester_name')||'').trim() || user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email || 'LearnLoop account';
    const {error}=await db.rpc('submit_committee_upgrade_request',{p_requester_type:requesterType,p_requester_name:requesterName,p_requested_features:features,p_details:details||null});
    if(error){msg(error.message,true);return;}msg('Request submitted. Payment instructions will appear when the payment process is enabled.');e.currentTarget.reset();await load();
  });
  mount.querySelector('#llVerifiedApplyForm').addEventListener('submit',async e=>{
    e.preventDefault();const v=Object.fromEntries(new FormData(e.currentTarget));msg('Submitting verification application…');
    const {error}=await db.rpc('submit_learnloop_verified_application',{p_applicant_name:v.applicant_name,p_identity_method:v.identity_method||null});
    if(error){msg(error.message,true);return;}msg('Verification application submitted for review.');e.currentTarget.reset();await load();
  });
  load();
};
document.addEventListener('DOMContentLoaded', () => {
  const mount = document.getElementById('learnloopPaidFeatures');
  if (mount) window.initLearnLoopPaidFeatures(mount);
});
