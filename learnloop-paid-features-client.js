/* LearnLoop Rwanda — School/Teacher upgrade catalogue and request flow.
   Requires the existing committee upgrade migrations and authenticated Supabase client. */
window.initLearnLoopPaidFeatures = (mountArg, requesterTypeArg) => {
  const mount = typeof mountArg === 'string' ? document.querySelector(mountArg) : mountArg;
  const db = window.learnLoopPortalSupabase || window.learnLoopSupabase || window.supabase;
  if (!mount || !db) return;
  if (mount.dataset.llPaidInitialized === 'true') return;
  const requesterType = requesterTypeArg || mount.dataset.requesterType;
  if (!['school', 'teacher', 'student'].includes(requesterType)) return;
  mount.dataset.llPaidInitialized = 'true';

  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = (amount, currency='RWF') => amount == null ? 'Quotation required' : `${esc(currency)} ${Number(amount).toLocaleString(undefined,{maximumFractionDigits:2})}`;
  const serviceMeta = {
    advanced_analytics:{icon:'▥',tag:'INSIGHTS & REPORTING',includes:['Institutional performance dashboard','Academic and enrolment trend reports','Class and subject comparisons','Exportable management reports']},
    custom_branding:{icon:'✧',tag:'INSTITUTIONAL IDENTITY',includes:['School logo and identity setup','Supported portal colour customisation','Branded school-facing pages','Supported branded reports']},
    digital_learning_services:{icon:'▤',tag:'DIGITAL LEARNING',includes:['Organised digital resource library','Teacher resource publishing tools','Class and subject learning collections','Student access to assigned resources']},
    expanded_storage:{icon:'▱',tag:'CAPACITY & DOCUMENTS',includes:['Additional storage allocation','Usage monitoring','Capacity notifications','Expanded approved file storage']},
    institution_visibility:{icon:'◎',tag:'PUBLIC SCHOOL PROFILE',includes:['Enhanced institutional profile','Approved school images and description','Programmes and contact information','Public profile preview and publishing']},
    priority_support:{icon:'◷',tag:'TECHNICAL ASSISTANCE',includes:['Priority support classification','Support case tracking','Configuration assistance','Published response targets']},
    school_portal_plus:{icon:'▦',tag:'ADVANCED WORKSPACE',includes:['Additional school administration tools','Expanded reporting and controls','Enhanced academic workflows','Guided setup for included capabilities']},
    teacher_tools_plus:{icon:'✎',tag:'TEACHER WORKSPACE',includes:['Expanded teacher planning tools','Additional class and lesson utilities','Teaching activity tools','Guided setup']},
    student_learning_plus:{icon:'▣',tag:'STUDENT WORKSPACE',includes:['Expanded learning tools','Additional study resources','Learning progress utilities','Guided setup']}
  };
  const iconFor = code => serviceMeta[code]?.icon || '◇';
  const includesFor = code => serviceMeta[code]?.includes || ['Service configuration','Access to the published package features','Activation and delivery record'];
  const titleTag = code => serviceMeta[code]?.tag || 'LEARNLOOP SERVICE';
  let catalog=[], owned=[], requests=[], selected=new Set(), busy=false;

  mount.innerHTML = `
    <section class="ll-paid-features-card ll-paid-${esc(requesterType)}">
      <header class="ll-paid-head">
        <div class="ll-paid-hero-copy"><span class="ll-paid-kicker">LEARNLOOP RWANDA · SERVICE MARKETPLACE</span><h2>${requesterType === 'school' ? 'Extend your school’s capabilities' : requesterType === 'teacher' ? 'Extend your teaching workspace' : 'Expand your learning workspace'}</h2>
        <p>Explore additional services, review what each package delivers and submit one request. LearnLoop reviews the request before any payment is due.</p>
        <div class="ll-paid-trust"><span>✓ Transparent service details</span><span>✓ Host-confirmed pricing</span><span>✓ No payment before approval</span></div></div>
        <div class="ll-paid-hero-mark" aria-hidden="true"><span>LL</span><small>LEARN · SHARE · GROW</small></div>
      </header>
      <div class="ll-paid-explain"><span class="ll-paid-step"><b>01</b><strong>Choose services</strong></span><span class="ll-paid-step-line"></span><span class="ll-paid-step"><b>02</b><strong>Review your request</strong></span><span class="ll-paid-step-line"></span><span class="ll-paid-step"><b>03</b><strong>Submit for review</strong></span><span class="ll-paid-step-line"></span><span class="ll-paid-step"><b>04</b><strong>Track delivery</strong></span></div>
      <div class="ll-paid-request-layout">
        <div class="ll-paid-catalog-column">
          <div class="ll-paid-section-head"><div><span class="ll-paid-eyebrow">SERVICE CATALOGUE</span><h3>Services available to your institution</h3><p>Open a service to review its deliverables. Already active or currently requested services cannot be submitted again.</p></div><span id="llPaidFeatureCount">Loading services…</span></div>
          <div id="llPaidFeatureChoices" class="ll-paid-feature-grid"><div class="ll-paid-loading">Loading the service catalogue…</div></div>
        </div>
        <aside class="ll-paid-request-summary">
          <span class="ll-paid-eyebrow">REQUEST BUILDER</span><h3>Your selected services</h3><p class="ll-paid-summary-intro">Your selection and available price information appear here.</p>
          <div class="ll-paid-quote"><div><small>Selected services</small><strong id="llPaidSelectedCount">0</strong></div><div><small>Estimated amount</small><strong id="llPaidSelectedTotal">RWF 0</strong></div><p id="llPaidQuoteNote">Choose one or more services to begin.</p></div>
          <form id="llPaidUpgradeForm">
            <label>${requesterType === 'school' ? 'School / institution name' : 'Requester name'}<input name="requester_name" maxlength="160" placeholder="Enter institution name" required></label>
            <label>What would you like LearnLoop to help you achieve?<textarea name="details" maxlength="1200" rows="4" placeholder="Add any requirements or setup details (optional)"></textarea></label>
            <button type="submit" id="llPaidSubmitButton" disabled>Submit upgrade request</button>
          </form>
          <div class="ll-paid-payment-note"><strong>Payment is not due yet</strong><span>LearnLoop will review your request and confirm the quotation. Official payment instructions appear only after approval. Do not send money before receiving verified instructions.</span></div>
          <p id="llPaidFeatureMessage" role="status" aria-live="polite"></p>
        </aside>
      </div>
      <section class="ll-paid-status-section"><div class="ll-paid-section-head"><div><span class="ll-paid-eyebrow">ACCOUNT ACTIVITY</span><h3>Your services and request history</h3><p>Follow submitted requests and see services already activated for your account.</p></div><button type="button" id="llPaidRefreshButton" class="ll-paid-refresh">Refresh</button></div><div id="llPaidFeatureStatus">Loading your requests…</div></section>
      <details class="ll-paid-verified"><summary>LearnLoop Verified application</summary><p>Apply separately for LearnLoop Verified. This is an identity-review service, not an automatic workspace upgrade.</p><form id="llVerifiedApplyForm"><label>Full name<input name="applicant_name" required maxlength="160"></label><label>Preferred identity-check method<input name="identity_method" maxlength="120" placeholder="For example: official school documentation"></label><button type="submit">Submit verification application</button></form></details>
    </section>`;

  const style = document.createElement('style');
  style.id = 'll-paid-features-style-v3';
  style.textContent = `
  #learnloopPaidFeatures{color:#eef2ff}
  #learnloopPaidFeatures .ll-paid-features-card{display:grid;gap:19px;padding:clamp(16px,2vw,27px);border:1px solid #263653;border-radius:20px;background:linear-gradient(145deg,#0e1a2c,#0a1322 75%);color:#f4f6ff;box-shadow:0 18px 48px rgba(0,0,0,.18)}
  #learnloopPaidFeatures .ll-paid-head{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:27px 29px;border:1px solid #34466b;border-radius:17px;background:radial-gradient(ellipse at 88% 8%,rgba(113,94,245,.28),transparent 35%),linear-gradient(115deg,#192b49,#111d32 67%,#20204a);min-height:176px}
  #learnloopPaidFeatures .ll-paid-hero-copy{max-width:740px}#learnloopPaidFeatures .ll-paid-kicker,#learnloopPaidFeatures .ll-paid-eyebrow{display:block;color:#aaa5ff;font-size:9px;font-weight:900;letter-spacing:1.55px}
  #learnloopPaidFeatures .ll-paid-head h2{font-size:clamp(24px,3vw,33px);line-height:1.12;letter-spacing:-.7px;margin:10px 0;color:#fff}#learnloopPaidFeatures .ll-paid-head p{max-width:680px;color:#c3cee2;font-size:12px;line-height:1.65;margin:0}
  #learnloopPaidFeatures .ll-paid-trust{display:flex;gap:14px;flex-wrap:wrap;margin-top:16px;color:#c8d6e9;font-size:10px;font-weight:650}#learnloopPaidFeatures .ll-paid-trust span:first-letter{color:#80dfbd}
  #learnloopPaidFeatures .ll-paid-hero-mark{width:105px;height:105px;flex:0 0 105px;border:1px solid #6158a6;border-radius:24px;display:grid;place-content:center;text-align:center;background:linear-gradient(145deg,rgba(112,96,241,.3),rgba(255,255,255,.04));transform:rotate(4deg)}#learnloopPaidFeatures .ll-paid-hero-mark span{font-size:38px;font-weight:950;letter-spacing:-4px}#learnloopPaidFeatures .ll-paid-hero-mark small{font-size:6px;letter-spacing:1px;color:#c9c3ff}
  #learnloopPaidFeatures .ll-paid-explain{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:13px 16px;border:1px solid #293b58;border-radius:13px;background:#111e31}#learnloopPaidFeatures .ll-paid-step{display:flex;align-items:center;gap:8px;white-space:nowrap}#learnloopPaidFeatures .ll-paid-step b{width:26px;height:26px;display:grid;place-items:center;border-radius:50%;background:#5144c7;color:#fff;font-size:10px}#learnloopPaidFeatures .ll-paid-step strong{font-size:10px;color:#e5eaff}#learnloopPaidFeatures .ll-paid-step-line{height:1px;flex:1;min-width:14px;background:#354462}
  #learnloopPaidFeatures .ll-paid-request-layout{display:grid;grid-template-columns:minmax(0,1fr) 315px;gap:17px;align-items:start}#learnloopPaidFeatures .ll-paid-catalog-column{min-width:0}#learnloopPaidFeatures .ll-paid-section-head{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin:5px 0 13px}#learnloopPaidFeatures .ll-paid-section-head h3{font-size:17px;margin:5px 0;color:#fff}#learnloopPaidFeatures .ll-paid-section-head p{font-size:11px;line-height:1.55;color:#aebbd1;margin:0;max-width:650px}#learnloopPaidFeatures #llPaidFeatureCount{font-size:10px;color:#b9b5ff;white-space:nowrap}
  #learnloopPaidFeatures .ll-paid-feature-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
  #learnloopPaidFeatures .ll-feature-choice{position:relative;display:flex;gap:12px;align-items:flex-start;min-width:0;min-height:154px;padding:16px;border:1px solid #30415f;border-radius:15px;background:linear-gradient(145deg,#172741,#111d30);cursor:pointer;transition:border-color .18s,background .18s,transform .18s,box-shadow .18s}
  #learnloopPaidFeatures .ll-feature-choice:hover:not(.is-disabled){border-color:#776cf0;background:linear-gradient(145deg,#1c2d4c,#17243a);transform:translateY(-2px);box-shadow:0 10px 24px rgba(0,0,0,.18)}#learnloopPaidFeatures .ll-feature-choice.is-selected{border-color:#8175ff;background:linear-gradient(145deg,#242650,#17233a);box-shadow:inset 0 0 0 1px rgba(129,117,255,.25)}#learnloopPaidFeatures .ll-feature-choice.is-disabled{opacity:.68;cursor:not-allowed}
  #learnloopPaidFeatures .ll-feature-choice input{position:absolute;top:15px;right:15px;width:17px;height:17px;margin:0;accent-color:#7869f2;cursor:pointer}#learnloopPaidFeatures .ll-feature-choice input:disabled{cursor:not-allowed}
  #learnloopPaidFeatures .ll-feature-icon{width:39px;height:39px;flex:0 0 39px;display:grid;place-items:center;border:1px solid #4b4b88;border-radius:12px;background:linear-gradient(145deg,#302f68,#202b49);color:#d4d0ff;font-size:19px;font-weight:800}
  #learnloopPaidFeatures .ll-feature-copy{display:grid;gap:6px;min-width:0;padding-right:18px}#learnloopPaidFeatures .ll-feature-tag{color:#aaa5ff;font-size:8px;font-weight:900;letter-spacing:1.15px}#learnloopPaidFeatures .ll-feature-copy b{font-size:13px;line-height:1.35;color:#f6f7ff}#learnloopPaidFeatures .ll-feature-copy>small{font-size:10px;line-height:1.5;color:#b4c1d7}#learnloopPaidFeatures .ll-feature-price{font-size:11px;font-weight:850;color:#e1dcff}#learnloopPaidFeatures .ll-feature-unpriced{color:#f2cf87;font-size:10px;font-weight:750}#learnloopPaidFeatures .ll-feature-owned{color:#87e2bb;font-size:9px;font-weight:850;text-transform:uppercase;letter-spacing:.5px}#learnloopPaidFeatures .ll-feature-pending{color:#f0cf8b;font-size:9px;font-weight:750}
  #learnloopPaidFeatures .ll-feature-includes{grid-column:1/-1;margin-top:3px;padding-top:8px;border-top:1px solid #30415f}#learnloopPaidFeatures .ll-feature-includes summary{color:#c9c7ff;font-size:10px;font-weight:800;cursor:pointer;list-style:none}#learnloopPaidFeatures .ll-feature-includes summary::-webkit-details-marker{display:none}#learnloopPaidFeatures .ll-feature-includes ul{margin:7px 0 0;padding-left:16px;color:#aebbd1;font-size:9px;line-height:1.7}
  #learnloopPaidFeatures .ll-paid-request-summary{position:sticky;top:15px;padding:18px;border:1px solid #414276;border-radius:16px;background:linear-gradient(155deg,#1a2040,#101a2b);box-shadow:0 14px 34px rgba(0,0,0,.2)}#learnloopPaidFeatures .ll-paid-request-summary h3{margin:5px 0;color:#fff;font-size:17px}#learnloopPaidFeatures .ll-paid-summary-intro{margin:0 0 13px;color:#aebbd1;font-size:10px;line-height:1.5}
  #learnloopPaidFeatures .ll-paid-quote{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:13px;border:1px solid #514e8c;border-radius:12px;background:#202448;margin:12px 0 14px}#learnloopPaidFeatures .ll-paid-quote>div{display:grid;gap:5px}#learnloopPaidFeatures .ll-paid-quote small{color:#b6bfd6;font-size:9px}#learnloopPaidFeatures .ll-paid-quote strong{color:#fff;font-size:17px;overflow-wrap:anywhere}#learnloopPaidFeatures .ll-paid-quote p{grid-column:1/-1;color:#b8c2d7;font-size:9px;line-height:1.5;margin:0}
  #learnloopPaidFeatures #llPaidUpgradeForm{display:grid;gap:11px}#learnloopPaidFeatures #llPaidUpgradeForm label,#learnloopPaidFeatures #llVerifiedApplyForm label{display:grid;gap:5px;color:#d6def0;font-size:10px;font-weight:750}#learnloopPaidFeatures #llPaidUpgradeForm input,#learnloopPaidFeatures #llPaidUpgradeForm textarea,#learnloopPaidFeatures #llVerifiedApplyForm input{width:100%;padding:10px 11px;border:1px solid #3a4b68;border-radius:9px;background:#0d1728;color:#f2f5ff;font:inherit;font-size:11px}#learnloopPaidFeatures #llPaidUpgradeForm textarea{resize:vertical}#learnloopPaidFeatures button{border:0;border-radius:10px;background:linear-gradient(100deg,#5948d8,#7659ee);color:#fff;padding:12px 14px;font-size:10px;font-weight:850;cursor:pointer}#learnloopPaidFeatures button:disabled{opacity:.45;cursor:not-allowed}#learnloopPaidFeatures #llPaidSubmitButton{width:100%;min-height:44px;box-shadow:0 8px 20px rgba(89,72,216,.2)}#learnloopPaidFeatures .ll-paid-payment-note{display:grid;gap:5px;margin-top:12px;padding:12px;border:1px solid #6a5631;border-radius:10px;background:#2a251b;color:#f1d99e;font-size:9px;line-height:1.55}#learnloopPaidFeatures .ll-paid-payment-note span{color:#d8c9a7}#learnloopPaidFeatures #llPaidFeatureMessage{min-height:16px;margin-top:9px;color:#80dfba;font-size:10px;line-height:1.5}
  #learnloopPaidFeatures .ll-paid-status-section{margin-top:2px;padding:17px;border:1px solid #30415f;border-radius:15px;background:#111e31}#learnloopPaidFeatures .ll-paid-status-section .ll-paid-section-head{align-items:center}#learnloopPaidFeatures .ll-paid-refresh{padding:8px 12px;background:#29335b;border:1px solid #4b5488}#learnloopPaidFeatures .ll-paid-status-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:9px}#learnloopPaidFeatures .ll-paid-status{padding:12px;border:1px solid #30415f;border-radius:11px;background:#0d192a;font-size:10px;line-height:1.55}#learnloopPaidFeatures .ll-paid-status strong{display:block;color:#f1f4ff;font-size:11px}#learnloopPaidFeatures .ll-paid-status small{display:block;color:#aebbd1;margin-top:5px}#learnloopPaidFeatures .ll-paid-status em{display:inline-block;margin-top:7px;padding:3px 7px;border-radius:20px;background:#26345a;color:#c9c6ff;font-size:8px;font-style:normal;font-weight:800;text-transform:uppercase}
  #learnloopPaidFeatures .ll-paid-verified{padding:13px;border:1px solid #30415f;border-radius:11px;background:#101c2d}#learnloopPaidFeatures .ll-paid-verified summary{cursor:pointer;color:#e7eaff;font-size:11px;font-weight:850}#learnloopPaidFeatures .ll-paid-verified p{margin:9px 0;color:#aebbd1;font-size:10px}#learnloopPaidFeatures #llVerifiedApplyForm{display:grid;gap:10px;max-width:480px}
  #learnloopPaidFeatures .ll-paid-loading{padding:20px;border:1px dashed #425174;border-radius:12px;color:#aebbd1;font-size:11px}
  @media(max-width:1050px){#learnloopPaidFeatures .ll-paid-request-layout{grid-template-columns:minmax(0,1fr) 290px}}
  @media(max-width:820px){#learnloopPaidFeatures .ll-paid-request-layout{grid-template-columns:1fr}#learnloopPaidFeatures .ll-paid-request-summary{position:static}#learnloopPaidFeatures .ll-paid-feature-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
  @media(max-width:620px){#learnloopPaidFeatures .ll-paid-head{padding:19px;align-items:flex-start}#learnloopPaidFeatures .ll-paid-hero-mark{display:none}#learnloopPaidFeatures .ll-paid-feature-grid{grid-template-columns:1fr}#learnloopPaidFeatures .ll-paid-explain{gap:8px}#learnloopPaidFeatures .ll-paid-step-line{display:none}#learnloopPaidFeatures .ll-paid-trust{display:grid;gap:6px}}
  `;
  if (!document.getElementById(style.id)) document.head.appendChild(style);

  const msg = (message,bad=false) => { const el=mount.querySelector('#llPaidFeatureMessage'); if(el){el.textContent=message;el.style.color=bad?'#ff9b9b':'#80dfba';} };
  const activeEntitlement = x => x.active && (!x.expires_at || new Date(x.expires_at).getTime()>Date.now());
  const statusLabel = value => String(value||'pending').replace(/_/g,' ');
  const renderTotal = () => {
    const choices=catalog.filter(f=>selected.has(f.feature_code));
    const unpriced=choices.filter(f=>f.price_amount==null);
    const currencies=[...new Set(choices.filter(f=>f.price_amount!=null).map(f=>f.currency||'RWF'))];
    const subtotal=choices.filter(f=>f.price_amount!=null).reduce((n,f)=>n+Number(f.price_amount),0);
    mount.querySelector('#llPaidSelectedCount').textContent=String(choices.length);
    let totalText='RWF 0',note='Choose one or more services to begin.';
    if(choices.length){
      totalText=currencies.length>1?'Mixed currencies':unpriced.length?(subtotal?`${money(subtotal,currencies[0])} + quote`:'Quote required'):money(subtotal,currencies[0]||'RWF');
      note=currencies.length>1?'Your selection contains different currencies. Submit separate requests for each currency.':unpriced.length?`${unpriced.length} service price(s) will be confirmed by LearnLoop before approval. No payment is due now.`:'This is an estimate. LearnLoop will confirm the final quotation before payment.';
    }
    mount.querySelector('#llPaidSelectedTotal').textContent=totalText;
    mount.querySelector('#llPaidQuoteNote').textContent=note;
    mount.querySelector('#llPaidSubmitButton').disabled=!choices.length||currencies.length>1||busy;
  };
  const renderCatalog = () => {
    const ownedCodes=new Set(owned.filter(activeEntitlement).map(x=>x.feature_code));
    const pendingCodes=new Set(requests.filter(x=>!['rejected','cancelled'].includes(x.status)).flatMap(x=>x.requested_features||[]));
    const available=catalog.filter(f=>!ownedCodes.has(f.feature_code)&&!pendingCodes.has(f.feature_code));
    mount.querySelector('#llPaidFeatureCount').textContent=`${available.length} available`;
    mount.querySelector('#llPaidFeatureChoices').innerHTML=catalog.map(f=>{
      const isOwned=ownedCodes.has(f.feature_code),isPending=pendingCodes.has(f.feature_code),isDisabled=isOwned||isPending;
      if(isDisabled) selected.delete(f.feature_code);
      const isSelected=selected.has(f.feature_code);
      const price=f.price_amount==null?'<small class="ll-feature-unpriced">Price awaiting host quotation</small>':`<small class="ll-feature-price">${money(f.price_amount,f.currency||'RWF')}${f.billing_period?` / ${esc(f.billing_period)}`:''}</small>`;
      const status=isOwned?'<small class="ll-feature-owned">✓ Already active · No duplicate charge</small>':isPending?'<small class="ll-feature-pending">Request already submitted</small>':'';
      return `<label class="ll-feature-choice ${isSelected?'is-selected':''} ${isDisabled?'is-disabled':''}" data-feature-card="${esc(f.feature_code)}">
        <span class="ll-feature-icon" aria-hidden="true">${iconFor(f.feature_code)}</span>
        <span class="ll-feature-copy"><small class="ll-feature-tag">${esc(titleTag(f.feature_code))}</small><b>${esc(f.title)}</b><small>${esc(f.description||'Additional LearnLoop service for your institution.')}</small>${price}${status}
        <details class="ll-feature-includes"><summary>What is included</summary><ul>${includesFor(f.feature_code).map(item=>`<li>${esc(item)}</li>`).join('')}</ul></details></span>
        <input type="checkbox" name="features" value="${esc(f.feature_code)}" aria-label="Select ${esc(f.title)}" ${isDisabled?'disabled':''} ${isSelected?'checked':''}>
      </label>`;
    }).join('')||'<p class="ll-paid-loading">No services are currently published for this account type.</p>';
    renderTotal();
  };
  const renderStatus = badge => {
    const ownedRows=owned.filter(activeEntitlement);
    const ownership=ownedRows.map(x=>{const feature=catalog.find(f=>f.feature_code===x.feature_code);return `<article class="ll-paid-status"><strong>${esc(feature?.title||x.feature_code)}</strong><em>Active</em><small>${x.expires_at?`Access expires ${esc(new Date(x.expires_at).toLocaleDateString())}`:'No expiry date recorded'}</small></article>`;}).join('');
    const history=requests.map(x=>{const names=(x.requested_features||[]).map(code=>catalog.find(f=>f.feature_code===code)?.title||code).join(', ');return `<article class="ll-paid-status"><strong>${esc(names||'Upgrade request')}</strong><em>${esc(statusLabel(x.status))}</em><small>Payment: ${esc(statusLabel(x.payment_status))} · Submitted: ${esc(new Date(x.created_at).toLocaleString())}</small><small>Reference: ${esc(String(x.id||'').slice(0,8).toUpperCase()||'Pending')}</small></article>`;}).join('');
    mount.querySelector('#llPaidFeatureStatus').innerHTML=`<h4 style="color:#e9edff;font-size:12px;margin:0 0 9px">Active services</h4><div class="ll-paid-status-grid">${ownership||'<p class="ll-paid-loading">No additional paid services are active yet.</p>'}</div><h4 style="color:#e9edff;font-size:12px;margin:16px 0 9px">Request history</h4><div class="ll-paid-status-grid">${history||'<p class="ll-paid-loading">No upgrade requests submitted yet.</p>'}</div><h4 style="color:#e9edff;font-size:12px;margin:16px 0 9px">LearnLoop Verified</h4><div class="ll-paid-status-grid"><article class="ll-paid-status"><strong>${badge?.active?'Verified account':'Not verified'}</strong>${badge?.verified_at?`<small>Verified ${esc(new Date(badge.verified_at).toLocaleDateString())}</small>`:''}</article></div>`;
  };
  const load = async () => {
    msg('Loading published services and current access…');
    const {data:{user},error:userError}=await db.auth.getUser();
    if(userError||!user){msg('Please sign in again to view or request upgrades.',true);return;}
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
    if(nameInput&&!nameInput.value){nameInput.value=requesterType==='school'?(window.schoolPortalRecord?.school_name||window.schoolPortalRecord?.name||user.user_metadata?.full_name||''):(user.user_metadata?.full_name||user.user_metadata?.name||'');}
    msg('Service catalogue and existing access are up to date.');
  };

  mount.querySelector('#llPaidFeatureChoices').addEventListener('change',e=>{
    const input=e.target.closest('input[name="features"]');if(!input||input.disabled)return;
    if(input.checked)selected.add(input.value);else selected.delete(input.value);
    const card=input.closest('.ll-feature-choice');card?.classList.toggle('is-selected',input.checked);renderTotal();
  });
  mount.querySelector('#llPaidRefreshButton').addEventListener('click',load);
  mount.querySelector('#llPaidUpgradeForm').addEventListener('submit',async e=>{
    e.preventDefault();if(busy)return;
    const features=[...selected];if(!features.length){msg('Select at least one service.',true);return;}
    const formData=new FormData(e.currentTarget),details=String(formData.get('details')||'').trim();
    const requesterName=String(formData.get('requester_name')||'').trim();if(!requesterName){msg('Enter the school or requester name.',true);return;}
    const submit=mount.querySelector('#llPaidSubmitButton');busy=true;submit.disabled=true;submit.textContent='Submitting request…';msg('Submitting your request for LearnLoop review…');
    try{
      const {data:{user},error:userError}=await db.auth.getUser();if(userError||!user)throw new Error('Please sign in again.');
      const {data,error}=await db.rpc('submit_committee_upgrade_request',{p_requester_type:requesterType,p_requester_name:requesterName,p_requested_features:features,p_details:details||null});
      if(error)throw error;
      selected.clear();e.currentTarget.reset();
      msg(`Request submitted successfully${data?` · Reference ${String(data).slice(0,8).toUpperCase()}`:''}. LearnLoop will review it and confirm prices before any payment is due.`);
      await load();
    }catch(error){console.error('LearnLoop upgrade request:',error);msg(error.message||'The request could not be submitted. Please try again.',true);}
    finally{busy=false;submit.textContent='Submit upgrade request';renderTotal();}
  });
  mount.querySelector('#llVerifiedApplyForm').addEventListener('submit',async e=>{
    e.preventDefault();const v=Object.fromEntries(new FormData(e.currentTarget));const button=e.currentTarget.querySelector('button');button.disabled=true;
    try{const {error}=await db.rpc('submit_learnloop_verified_application',{p_applicant_name:v.applicant_name,p_identity_method:v.identity_method||null});if(error)throw error;msg('Verification application submitted for review.');e.currentTarget.reset();await load();}
    catch(error){msg(error.message||'Verification application could not be submitted.',true);}finally{button.disabled=false;}
  });
  load();
};

document.addEventListener('DOMContentLoaded',()=>{const mount=document.getElementById('learnloopPaidFeatures');if(mount)window.initLearnLoopPaidFeatures?.(mount,mount.dataset.requesterType||'school');});
