/* LearnLoop paid feature requests + LearnLoop Verified requester-side workspace.
   Load after portal-auth.js. Shared by School and Teacher workspaces. */
window.initLearnLoopPaidFeatures = (mountArg, requesterTypeArg) => {
  const mount = typeof mountArg === 'string' ? document.querySelector(mountArg) : mountArg;
  const db = window.learnLoopPortalSupabase || window.learnLoopSupabase || window.supabase;
  if (!mount || !db) return;
  if (mount.dataset.llPaidInitialized === 'true') return;
  mount.dataset.llPaidInitialized = 'true';
  const requesterType = requesterTypeArg || mount.dataset.requesterType;
  if (!['school', 'teacher', 'student'].includes(requesterType)) return;

  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = (amount,currency='RWF') => amount==null ? 'Price not set' : `${esc(currency)} ${Number(amount).toLocaleString(undefined,{maximumFractionDigits:2})}`;
  let catalog=[], owned=[], requests=[], selected=new Set();

  mount.innerHTML = `
    <section class="ll-paid-features-card ll-paid-${esc(requesterType)}">
      <header class="ll-paid-head">
        <div class="ll-paid-hero-copy"><span class="ll-paid-kicker">LEARNLOOP RWANDA · SCHOOL SERVICES</span><h2>${requesterType === 'school' ? 'Build a stronger school workspace' : 'Extend your teaching workspace'}</h2>
        <p>${requesterType === 'school' ? 'Choose the additional services your school needs. Review transparent pricing, submit one request and track its progress from this workspace.' : 'Choose additional services for your teaching workspace. Review transparent pricing and track your request from here.'}</p></div>
        <div class="ll-paid-hero-mark" aria-hidden="true"><span>LL</span><small>LEARN · SHARE · GROW</small></div>
      </header>
      <div class="ll-paid-explain"><span class="ll-paid-step"><b>01</b><strong>Choose services</strong></span><span class="ll-paid-step-line"></span><span class="ll-paid-step"><b>02</b><strong>Review request</strong></span><span class="ll-paid-step-line"></span><span class="ll-paid-step"><b>03</b><strong>Submit for review</strong></span></div>
      <div class="ll-paid-request-layout">
        <div class="ll-paid-catalog-column">
          <div class="ll-paid-section-head"><div><span class="ll-paid-eyebrow">SERVICE CATALOGUE</span><h3>Available school upgrades</h3><p>Select only the services your school needs. Features already active are marked and cannot be requested again.</p></div><span id="llPaidFeatureCount">Loading…</span></div>
          <div id="llPaidFeatureChoices" class="ll-paid-feature-grid">Loading available features…</div>
        </div>
        <aside class="ll-paid-request-summary">
          <span class="ll-paid-eyebrow">YOUR REQUEST</span><h3>Request summary</h3><p class="ll-paid-summary-intro">Your selection and estimated cost will update as you choose services.</p>
          <div class="ll-paid-quote">
            <div><small>Selected services</small><strong id="llPaidSelectedCount">0</strong></div>
            <div><small>Estimated total</small><strong id="llPaidSelectedTotal">RWF 0</strong></div>
            <p id="llPaidQuoteNote">Select features to calculate your request total.</p>
          </div>
          <form id="llPaidUpgradeForm">
            <label>School / institution name<input name="requester_name" maxlength="160" placeholder="Your school name"></label>
            <label>Reason for this request<textarea name="details" maxlength="1200" rows="4" placeholder="Briefly explain what your school needs (optional)"></textarea></label>
            <button type="submit" id="llPaidSubmitButton">Submit upgrade request</button>
          </form>
          <div class="ll-paid-payment-note"><strong>Payment is not due yet</strong><span>LearnLoop will review your request first. Official payment destination and instructions will appear here when configured. Do not send payment before receiving them.</span></div>
          <p id="llPaidFeatureMessage" role="status" aria-live="polite"></p>
        </aside>
      </div>
      <section class="ll-paid-status-section"><div class="ll-paid-section-head"><div><span class="ll-paid-eyebrow">ACCOUNT ACTIVITY</span><h3>Your upgrade activity</h3><p>See which services are active and follow requests already submitted.</p></div></div><div id="llPaidFeatureStatus">Loading your requests…</div></section>
      <details class="ll-paid-verified"><summary>LearnLoop Verified application</summary>
        <p>Apply separately for LearnLoop Verified. This is an identity-review service, not an automatic workspace upgrade.</p>
        <form id="llVerifiedApplyForm"><label>Full name<input name="applicant_name" required maxlength="160"></label><label>Preferred identity-check method<input name="identity_method" maxlength="120" placeholder="For example: official school documentation"></label><button type="submit">Submit verification application</button></form>
      </details>
    </section>`;

  const style = document.createElement('style');
  style.id = 'll-paid-features-style-v2';
  style.textContent = `
  #learnloopPaidFeatures{color:var(--ink,#edf2ff)}
  #learnloopPaidFeatures .ll-paid-features-card{display:grid;gap:19px;padding:clamp(18px,2.4vw,30px);border:1px solid var(--line,#293750);border-radius:20px;background:linear-gradient(145deg,#111d31 0%,#0b1423 72%);color:inherit;box-shadow:0 18px 48px rgba(0,0,0,.18)}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-head{padding:25px 26px;border:1px solid #344365;border-radius:16px;background:radial-gradient(ellipse at 92% 8%,rgba(103,89,232,.23),transparent 38%),linear-gradient(120deg,#182744,#111c30 72%);min-height:150px}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-head>div{max-width:680px}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-head h2{font-size:clamp(23px,3vw,31px);letter-spacing:-.7px;margin:10px 0 8px}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-kicker{font-size:9px;letter-spacing:1.7px}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-account-type{background:rgba(100,88,232,.14);white-space:nowrap}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-explain{grid-template-columns:1fr;gap:7px;padding:15px 18px;background:rgba(25,39,63,.72);border-color:#334766}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-step-label{font-size:9px;letter-spacing:1.4px;font-weight:800;color:#a9a2ff}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-explain strong{font-size:13px;color:#f0f3ff}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-explain i{font-style:normal;color:#958aff;padding:0 5px}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-section-head{padding:4px 1px}
  #learnloopPaidFeatures .ll-paid-school .ll-feature-choice{min-height:132px;padding:16px;background:linear-gradient(145deg,#142239,#0e192a);border-color:#2d3e59;transition:border-color .18s,transform .18s,background .18s}
  #learnloopPaidFeatures .ll-paid-school .ll-feature-choice:not(.is-owned):hover{border-color:#766cf0;transform:translateY(-2px);background:#172641}
  #learnloopPaidFeatures .ll-paid-school .ll-feature-choice b{font-size:13px}
  #learnloopPaidFeatures .ll-paid-school .ll-feature-price{font-size:12px}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-quote{padding:18px 20px;background:linear-gradient(115deg,#211f4b,#171d38);border-color:#514b91}
  #learnloopPaidFeatures .ll-paid-school #llPaidUpgradeForm{grid-template-columns:1fr 1fr;gap:14px;padding:18px;border:1px solid #2d3e59;border-radius:15px;background:rgba(17,29,48,.78)}
  #learnloopPaidFeatures .ll-paid-school #llPaidUpgradeForm label:nth-child(2){grid-column:1/-1}
  #learnloopPaidFeatures .ll-paid-school #llPaidUpgradeForm button{grid-column:1/-1;min-height:44px;padding:12px 20px;box-shadow:0 7px 18px rgba(85,72,232,.22)}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-payment-note{padding:15px 18px}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-status{padding:14px 15px;background:#101d30}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-status-section{padding-top:20px}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-verified{background:#101c2d;padding:15px 17px}
  #learnloopPaidFeatures .ll-paid-head{display:flex;justify-content:space-between;align-items:flex-start;gap:18px}
  #learnloopPaidFeatures .ll-paid-kicker{font-size:9px;font-weight:800;letter-spacing:1.8px;color:#aaa2ff}
  #learnloopPaidFeatures h2{margin:7px 0;font-size:23px;color:inherit}
  #learnloopPaidFeatures h3{margin:0 0 5px;font-size:15px;color:inherit}
  #learnloopPaidFeatures p{margin:0;color:var(--muted,#9aa8c0);font-size:12px;line-height:1.65}
  #learnloopPaidFeatures .ll-paid-account-type{padding:7px 10px;border:1px solid #514a9b;border-radius:99px;color:#c8c2ff;font-size:9px;font-weight:800;letter-spacing:1px}
  #learnloopPaidFeatures .ll-paid-explain,#learnloopPaidFeatures .ll-paid-payment-note{display:grid;gap:4px;padding:12px 14px;border:1px solid #39456a;border-radius:11px;background:#171f38;font-size:11px;line-height:1.6}
  #learnloopPaidFeatures .ll-paid-explain span,#learnloopPaidFeatures .ll-paid-payment-note span{color:#b6c2d8}
  #learnloopPaidFeatures .ll-paid-payment-note{border-color:#5c4c2e;background:#282318}
  #learnloopPaidFeatures .ll-paid-payment-note strong{color:#f0d18e}
  #learnloopPaidFeatures .ll-paid-section-head{display:flex;justify-content:space-between;align-items:center;gap:12px}
  #learnloopPaidFeatures .ll-paid-section-head>span{font-size:10px;color:#a9a2ff}
  #learnloopPaidFeatures .ll-paid-feature-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  #learnloopPaidFeatures .ll-feature-choice{display:flex;gap:10px;align-items:flex-start;padding:13px;border:1px solid var(--line,#293750);border-radius:12px;background:#0c1627;cursor:pointer}
  #learnloopPaidFeatures .ll-feature-choice.is-owned{opacity:.72;border-color:#276d5a;background:#10251f;cursor:default}
  #learnloopPaidFeatures .ll-feature-choice input{margin-top:3px;accent-color:#8177f3}
  #learnloopPaidFeatures .ll-feature-choice span{display:grid;gap:5px;min-width:0}
  #learnloopPaidFeatures .ll-feature-choice b{font-size:12px;color:#edf2ff}
  #learnloopPaidFeatures .ll-feature-choice small{font-size:10px;line-height:1.5;color:#a6b3c9}
  #learnloopPaidFeatures .ll-feature-price{font-weight:800;color:#d2ceff!important}
  #learnloopPaidFeatures .ll-feature-owned{font-size:9px;font-weight:800;color:#7be0b7!important;text-transform:uppercase;letter-spacing:.7px}
  #learnloopPaidFeatures .ll-feature-unpriced{color:#f1c87f!important}
  #learnloopPaidFeatures .ll-paid-quote{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:14px;border:1px solid #514a9b;border-radius:12px;background:#171b35}
  #learnloopPaidFeatures .ll-paid-quote>div{display:grid;gap:4px}
  #learnloopPaidFeatures .ll-paid-quote small{font-size:10px;color:#a9b4ca}
  #learnloopPaidFeatures .ll-paid-quote strong{font-size:19px;color:#fff}
  #learnloopPaidFeatures .ll-paid-quote p{grid-column:1/-1}
  #learnloopPaidFeatures form{display:grid;gap:11px}
  #learnloopPaidFeatures form label{display:grid;gap:6px;font-size:11px;font-weight:700}
  #learnloopPaidFeatures input:not([type=checkbox]),#learnloopPaidFeatures textarea{width:100%;padding:11px;border:1px solid #394866;border-radius:9px;background:#0b1525;color:#edf2ff;font:inherit}
  #learnloopPaidFeatures button{justify-self:start;padding:11px 16px;border:0;border-radius:9px;background:#6558e8;color:#fff;font-size:11px;font-weight:800;cursor:pointer}
  #learnloopPaidFeatures button:disabled{opacity:.55;cursor:not-allowed}
  #learnloopPaidFeatures .ll-paid-status{margin-top:8px;padding:11px 12px;border:1px solid var(--line,#293750);border-radius:10px;background:#0c1627;font-size:11px;line-height:1.6}
  #learnloopPaidFeatures .ll-paid-status strong{color:#edf2ff}
  #learnloopPaidFeatures .ll-paid-status small{display:block;color:#9aa8c0;margin-top:4px}
  #learnloopPaidFeatures .ll-paid-status-section{border-top:1px solid var(--line,#293750);padding-top:14px}
  #learnloopPaidFeatures .ll-paid-verified{padding:12px;border:1px solid var(--line,#293750);border-radius:11px}
  #learnloopPaidFeatures .ll-paid-verified summary{cursor:pointer;font-size:12px;font-weight:800}
  #learnloopPaidFeatures .ll-paid-verified p{margin:10px 0}
  #learnloopPaidFeatures #llPaidFeatureMessage{min-height:16px;font-size:11px}
  #learnloopPaidFeatures .ll-paid-features-card{padding:clamp(16px,2vw,26px);gap:20px;border-radius:18px}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-head{display:flex;align-items:center;justify-content:space-between;min-height:190px;padding:28px 30px;overflow:hidden;background:radial-gradient(circle at 82% 20%,rgba(111,97,245,.30),transparent 28%),linear-gradient(112deg,#172945 0%,#111d31 58%,#20204b 100%)}
  #learnloopPaidFeatures .ll-paid-hero-copy{max-width:690px}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-head h2{max-width:620px;font-size:clamp(25px,3vw,34px);line-height:1.12;margin:12px 0}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-head p{max-width:620px;font-size:13px;color:#c0cce0}
  #learnloopPaidFeatures .ll-paid-hero-mark{width:118px;height:118px;flex:0 0 118px;border:1px solid rgba(195,190,255,.35);border-radius:28px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(145deg,rgba(115,101,242,.28),rgba(255,255,255,.04));box-shadow:0 16px 40px rgba(0,0,0,.18);transform:rotate(5deg)}
  #learnloopPaidFeatures .ll-paid-hero-mark span{font-size:42px;font-weight:900;letter-spacing:-4px;color:#fff}
  #learnloopPaidFeatures .ll-paid-hero-mark small{font-size:6px;letter-spacing:1px;color:#c7c2ff}
  #learnloopPaidFeatures .ll-paid-explain{display:flex;align-items:center;gap:12px;padding:14px 18px;background:#111d30;border-color:#2c3c58}
  #learnloopPaidFeatures .ll-paid-step{display:flex;align-items:center;gap:9px;white-space:nowrap}
  #learnloopPaidFeatures .ll-paid-step b{display:grid;place-items:center;width:27px;height:27px;border-radius:50%;background:#292654;color:#c9c4ff;font-size:10px}
  #learnloopPaidFeatures .ll-paid-step strong{font-size:11px;color:#e7ebf7}
  #learnloopPaidFeatures .ll-paid-step-line{height:1px;flex:1;background:#35415b}
  #learnloopPaidFeatures .ll-paid-request-layout{display:grid;grid-template-columns:minmax(0,1fr) 310px;gap:18px;align-items:start}
  #learnloopPaidFeatures .ll-paid-catalog-column{min-width:0}
  #learnloopPaidFeatures .ll-paid-eyebrow{display:block;margin-bottom:6px;font-size:9px;font-weight:900;letter-spacing:1.4px;color:#a9a2ff}
  #learnloopPaidFeatures .ll-paid-section-head{align-items:flex-end;margin-bottom:13px}
  #learnloopPaidFeatures .ll-paid-section-head h3,#learnloopPaidFeatures .ll-paid-request-summary h3{font-size:17px;margin:0 0 5px}
  #learnloopPaidFeatures .ll-paid-section-head p{max-width:600px}
  #learnloopPaidFeatures .ll-paid-feature-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
  #learnloopPaidFeatures .ll-paid-school .ll-feature-choice{min-height:144px;padding:17px;border-radius:14px}
  #learnloopPaidFeatures .ll-feature-choice input{width:17px;height:17px;flex:0 0 17px}
  #learnloopPaidFeatures .ll-feature-choice b{font-size:13px}
  #learnloopPaidFeatures .ll-feature-choice small{font-size:11px}
  #learnloopPaidFeatures .ll-paid-request-summary{position:sticky;top:18px;padding:19px;border:1px solid #3a3b70;border-radius:16px;background:linear-gradient(155deg,#171d37,#101a2b);box-shadow:0 14px 34px rgba(0,0,0,.18)}
  #learnloopPaidFeatures .ll-paid-summary-intro{margin:0 0 14px}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-quote{grid-template-columns:1fr 1fr;padding:15px;margin-bottom:14px}
  #learnloopPaidFeatures .ll-paid-quote strong{font-size:18px;overflow-wrap:anywhere}
  #learnloopPaidFeatures .ll-paid-school #llPaidUpgradeForm{display:grid;grid-template-columns:1fr;gap:12px;padding:0;border:0;background:transparent}
  #learnloopPaidFeatures .ll-paid-school #llPaidUpgradeForm label:nth-child(2){grid-column:auto}
  #learnloopPaidFeatures .ll-paid-school #llPaidUpgradeForm button{grid-column:auto;width:100%;min-height:46px}
  #learnloopPaidFeatures .ll-paid-school .ll-paid-payment-note{margin-top:13px;padding:13px;border-radius:11px}
  #learnloopPaidFeatures .ll-paid-status-section{margin-top:3px}
  #learnloopPaidFeatures .ll-paid-status-section .ll-paid-status{display:inline-block;vertical-align:top;width:min(100%,340px);margin:7px 8px 0 0}
  @media(max-width:980px){#learnloopPaidFeatures .ll-paid-request-layout{grid-template-columns:minmax(0,1fr) 285px}}
  @media(max-width:760px){#learnloopPaidFeatures .ll-paid-request-layout{grid-template-columns:1fr}#learnloopPaidFeatures .ll-paid-request-summary{position:static}#learnloopPaidFeatures .ll-paid-explain{flex-wrap:wrap}#learnloopPaidFeatures .ll-paid-step-line{min-width:18px}}
  @media(max-width:700px){#learnloopPaidFeatures .ll-paid-feature-grid{grid-template-columns:1fr}#learnloopPaidFeatures .ll-paid-head{flex-direction:column}#learnloopPaidFeatures .ll-paid-quote strong{font-size:16px}#learnloopPaidFeatures .ll-paid-school #llPaidUpgradeForm{grid-template-columns:1fr}#learnloopPaidFeatures .ll-paid-school #llPaidUpgradeForm label:nth-child(2){grid-column:auto}#learnloopPaidFeatures .ll-paid-school #llPaidUpgradeForm button{grid-column:auto}#learnloopPaidFeatures .ll-paid-school .ll-paid-head{padding:19px}}
  `;
  if (!document.getElementById(style.id)) document.head.appendChild(style);

  const msg = (text,bad=false) => {
    const el=mount.querySelector('#llPaidFeatureMessage');
    if(el){el.textContent=text;el.style.color=bad?'#ff9b9b':'#79ddb2';}
  };
  const activeEntitlement = x => x.active && (!x.expires_at || new Date(x.expires_at).getTime()>Date.now());
  const renderTotal = () => {
    const choices=catalog.filter(f=>selected.has(f.feature_code));
    const invalid=choices.some(f=>f.price_amount==null);
    const currencies=[...new Set(choices.map(f=>f.currency||'RWF'))];
    const total=choices.reduce((n,f)=>n+Number(f.price_amount||0),0);
    mount.querySelector('#llPaidSelectedCount').textContent=String(choices.length);
    mount.querySelector('#llPaidSelectedTotal').textContent=invalid?'Price required':currencies.length>1?'Mixed currencies':money(total,currencies[0]||'RWF');
    mount.querySelector('#llPaidQuoteNote').textContent=invalid?'A selected feature has no published price. It cannot be submitted until the host sets a price.':currencies.length>1?'Please select features in one currency per request.':choices.length?'Only selected features not already active are included.':'Select features to calculate your request total.';
    mount.querySelector('#llPaidSubmitButton').disabled=!choices.length||invalid||currencies.length>1;
  };
  const renderCatalog = () => {
    const ownedCodes=new Set(owned.filter(activeEntitlement).map(x=>x.feature_code));
    const pendingCodes=new Set(requests.filter(x=>!['rejected','cancelled'].includes(x.status)).flatMap(x=>x.requested_features||[]));
    const available=catalog.filter(f=>!ownedCodes.has(f.feature_code));
    mount.querySelector('#llPaidFeatureCount').textContent=`${available.length} available`;
    mount.querySelector('#llPaidFeatureChoices').innerHTML=catalog.map(f=>{
      const isOwned=ownedCodes.has(f.feature_code),isPending=pendingCodes.has(f.feature_code);
      if(isOwned||isPending) selected.delete(f.feature_code);
      const price=f.price_amount==null?'<small class="ll-feature-unpriced">Price not set yet</small>':`<small class="ll-feature-price">${money(f.price_amount,f.currency||'RWF')}</small>`;
      return `<label class="ll-feature-choice ${isOwned?'is-owned':''}">
        <input type="checkbox" name="features" value="${esc(f.feature_code)}" ${isOwned||isPending||f.price_amount==null?'disabled':''} ${selected.has(f.feature_code)?'checked':''}>
        <span><b>${esc(f.title)}</b><small>${esc(f.description||'')}</small>${price}
        ${isOwned?'<small class="ll-feature-owned">Already active · No charge</small>':isPending?'<small>Already included in a request under review</small>':''}</span>
      </label>`;
    }).join('')||'<p>No upgrade features are currently available. Please check again later.</p>';
    mount.querySelectorAll('input[name="features"]').forEach(input=>input.addEventListener('change',()=>{
      input.checked?selected.add(input.value):selected.delete(input.value);renderTotal();
    }));
    renderTotal();
  };
  const renderStatus = badge => {
    const ownedRows=owned.filter(activeEntitlement);
    const ownership=ownedRows.map(x=>{
      const feature=catalog.find(f=>f.feature_code===x.feature_code);
      return `<div class="ll-paid-status"><strong>${esc(feature?.title||x.feature_code)}</strong> · Active${x.expires_at?`<small>Expires ${esc(new Date(x.expires_at).toLocaleDateString())}</small>`:''}</div>`;
    }).join('')||'<p>No additional paid features are active yet.</p>';
    const history=requests.map(x=>{
      const names=(x.requested_features||[]).map(code=>catalog.find(f=>f.feature_code===code)?.title||code).join(', ');
      return `<div class="ll-paid-status"><strong>${esc(names||'Upgrade request')}</strong><small>Request: ${esc(x.status)} · Payment: ${esc(x.payment_status)} · Submitted: ${esc(new Date(x.created_at).toLocaleString())}</small></div>`;
    }).join('')||'<p>No upgrade requests submitted yet.</p>';
    mount.querySelector('#llPaidFeatureStatus').innerHTML=`<h4>Features already active</h4>${ownership}<h4 style="margin-top:14px">Request history</h4>${history}<h4 style="margin-top:14px">LearnLoop Verified</h4><div class="ll-paid-status">${badge?.active?'Verified account':'Not verified'}${badge?.verified_at?` · ${esc(new Date(badge.verified_at).toLocaleDateString())}`:''}</div>`;
  };
  const load = async () => {
    msg('Loading current access and prices…');
    const {data:{user},error:userError}=await db.auth.getUser();
    if(userError||!user){msg('Please sign in to view or request upgrades.',true);return;}
    const [cat,res,ver,ent,badge]=await Promise.all([
      db.from('committee_upgrade_catalog').select('feature_code,title,description,price_amount,currency,requester_types').eq('is_active',true).contains('requester_types',[requesterType]).order('title'),
      db.from('committee_upgrade_requests').select('id,requested_features,status,payment_status,created_at').eq('requester_user_id',user.id).order('created_at',{ascending:false}),
      db.from('committee_verified_applications').select('id,status,payment_status,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(3),
      db.from('committee_feature_entitlements').select('feature_code,active,expires_at').eq('user_id',user.id).eq('active',true),
      db.from('learnloop_verified_badges').select('active,verified_at').eq('user_id',user.id).maybeSingle()
    ]);
    for(const result of [cat,res,ver,ent,badge]) if(result.error){msg(result.error.message,true);return;}
    catalog=cat.data||[];requests=res.data||[];owned=ent.data||[];
    renderCatalog();renderStatus(badge.data);
    const nameInput=mount.querySelector('input[name="requester_name"]');
    if(nameInput&&!nameInput.value){
      nameInput.value=requesterType==='school'
        ? (window.schoolPortalRecord?.school_name||window.schoolPortalRecord?.name||user.user_metadata?.full_name||'')
        : (user.user_metadata?.full_name||user.user_metadata?.name||'');
    }
    msg('Prices and existing access are up to date.');
  };

  mount.querySelector('#llPaidUpgradeForm').addEventListener('submit',async e=>{
    e.preventDefault();
    const features=[...selected];
    if(!features.length){msg('Select at least one new feature.',true);return;}
    const formData=new FormData(e.currentTarget);
    const details=formData.get('details');
    const submit=mount.querySelector('#llPaidSubmitButton');
    submit.disabled=true;submit.textContent='Submitting…';
    msg('Submitting your request…');
    const {data:{user},error:userError}=await db.auth.getUser();
    if(userError||!user){msg('Please sign in again.',true);submit.disabled=false;submit.textContent='Submit upgrade request';return;}
    const requesterName=String(formData.get('requester_name')||'').trim()||user.user_metadata?.full_name||user.user_metadata?.name||user.email||'LearnLoop account';
    const {error}=await db.rpc('submit_committee_upgrade_request',{
      p_requester_type:requesterType,p_requester_name:requesterName,p_requested_features:features,p_details:details||null
    });
    submit.textContent='Submit upgrade request';
    if(error){msg(error.message,true);renderTotal();return;}
    selected.clear();e.currentTarget.reset();
    msg('Request submitted successfully. No payment is due yet. Payment instructions will be published here after LearnLoop configures the payment destination.');
    await load();
  });
  mount.querySelector('#llVerifiedApplyForm').addEventListener('submit',async e=>{
    e.preventDefault();
    const v=Object.fromEntries(new FormData(e.currentTarget));
    msg('Submitting verification application…');
    const {error}=await db.rpc('submit_learnloop_verified_application',{p_applicant_name:v.applicant_name,p_identity_method:v.identity_method||null});
    if(error){msg(error.message,true);return;}
    msg('Verification application submitted for review.');e.currentTarget.reset();await load();
  });
  load();
};
document.addEventListener('DOMContentLoaded',()=>{
  const mount=document.getElementById('learnloopPaidFeatures');
  if(mount)window.initLearnLoopPaidFeatures?.(mount);
});
