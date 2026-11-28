window.FEReview=(()=>{
 const DAY=86400000;
 function due(entry,now=Date.now()){return !!entry&&(!entry.nextReviewAt||new Date(entry.nextReviewAt).getTime()<=now)}
 function schedule(previous,status,now=Date.now()){
  if(!['known','shaky','weak'].includes(status))throw new RangeError('Unknown review status');
  const old=previous||{},count=Number(old.reviewCount)||0;
  // Only advance a successful interval when the preceding review is due.
  const streak=status==='known'?(old.status==='known'&&!due(old,now)?Math.max(1,Number(old.successStreak)||1):(Number(old.successStreak)||0)+1):0;
  const days=[1,3,7,14,30][Math.min(Math.max(streak-1,0),4)];
  const delay=status==='known'?days*DAY:status==='shaky'?DAY:10*60000;
  return{status,updatedAt:new Date(now).toISOString(),nextReviewAt:new Date(now+delay).toISOString(),successStreak:streak,reviewCount:count+1};
 }
 function dateLabel(iso){return iso?new Intl.DateTimeFormat('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(iso)):'未設定'}
 return{due,schedule,dateLabel};
})();

window.FEStudy=(()=>{
 const KEY='fe-completion-20261213-v1-depth-study';
 let state=readJSON(KEY,{recall:{},labs:{}});
 state.recall ||= {}; state.labs ||= {};
 const save=()=>storage.setItem(KEY,JSON.stringify(state));
 const fmt=x=>Number(x).toLocaleString('ja-JP',{maximumFractionDigits:5});
 const CONFIG={
 9:{title:'ヒット率と実効アクセス時間',fields:[['hit','ヒット時（ナノ秒）',10,1,10000],['miss','ミス時（ナノ秒）',60,1,10000],['rate','ヒット率（％）',80,0,100]],calc:p=>`平均 ${fmt(p.hit*p.rate/100+p.miss*(1-p.rate/100))} ナノ秒`},
 23:{title:'伝送速度と所要時間',fields:[['size','データ量（MB）',450,1,100000],['speed','回線速度（Mbps）',100,1,10000],['use','回線利用率（％）',60,1,100]],calc:p=>`所要時間 ${fmt(p.size*8/(p.speed*p.use/100))} 秒`},
 54:{title:'増員後の打合せ回数の増加',fields:[['people','増員前の人数',8,2,10000],['extra','増員する人数',2,0,10000]],calc:p=>{
  const meetings=n=>n*(n-1)/2;
  return `打合せは ${fmt(meetings(p.people+p.extra)-meetings(p.people))} 回増加`;
 }},
 55:{title:'損益分岐点の売上高',fields:[['price','単価（円）',1000,1,100000],['cost','単位変動費（円）',600,0,100000],['fixed','固定費（円）',4000000,0,1000000000]],calc:p=>p.price<=p.cost?'単価が単位変動費を上回る値を指定してください。':`損益分岐点売上高 ${fmt(p.fixed/(1-p.cost/p.price))} 円`}
 };
 function mountLab(q){
  const c=CONFIG[q.n];if(!c)return null;
  const section=document.createElement('details');section.className='practice-lab';section.id=`lab-${q.n}`;
  section.innerHTML=`<summary>任意の参考演習：${esc(c.title)}</summary><p class="lab-note">まず結果を予想し、条件を変えて比較してください。</p><form class="lab-inputs">${c.fields.map(([key,label,value,min,max])=>`<label>${esc(label)}<input type="number" data-param="${key}" min="${min}" max="${max}" step="${['time','speed'].includes(key)?'0.1':'1'}" value="${esc(state.labs[q.n]?.[key]??value)}"></label>`).join('')}</form><p class="lab-result" aria-live="polite"></p>`;
  const show=()=>{const params={};let valid=true;section.querySelectorAll('[data-param]').forEach(input=>{params[input.dataset.param]=Number(input.value);if(input.value===''||!input.checkValidity())valid=false});section.querySelector('.lab-result').textContent=valid?c.calc(params):'各入力欄の範囲内で値を入力してください。';if(valid){state.labs[q.n]=params;save()}};
  section.querySelector('form').onsubmit=e=>e.preventDefault();section.oninput=show;show();return section;
 }
 function enhanceQuestion(node,q){
  const root=node.querySelector('.review-content');
  const fast=document.createElement('section');fast.className='fast-route';fast.innerHTML=`<p class="study-step">まずは要点</p><h3>この問題を解くための要点</h3><p>${esc(q.keyPoint)}</p>`;root.prepend(fast);
  const lab=mountLab(q);if(lab)root.append(lab);
  const recall=document.createElement('details');recall.className='recall-check reference-details';const record=state.recall[q.n]||{};
  recall.innerHTML=`<summary>任意のメモ・説明練習（課題の提出欄ではありません）</summary><div class="reference-body"><h3>説明を整理したいときに</h3><p class="reference-hint">メモと自己評価はこのブラウザに保存されます。</p><p>${esc(q.deep.check)}</p><label for="recall-${q.n}">あなたの説明（自動保存）</label><textarea id="recall-${q.n}" maxlength="1000" rows="3" placeholder="正答の根拠を自分の言葉で書きましょう。">${esc(record.draft||'')}</textarea><details class="recall-example"><summary>解答例と比べる</summary><p>${esc(q.deep.answer)}</p><p>説明の理解度は自己評価です。</p><button type="button" data-recall="known">自力で説明できた</button><button type="button" data-recall="again">もう一度確認する</button></details><p class="recall-state" aria-live="polite"></p></div>`;
  const show=()=>{const s=state.recall[q.n]?.status;recall.querySelector('.recall-state').textContent=s==='known'?'自己評価：自力で説明できた':s==='again'?'自己評価：もう一度確認する':'説明を書いてから解答例を確認しましょう。'};
  recall.querySelector('textarea').oninput=e=>{state.recall[q.n]={...(state.recall[q.n]||{}),draft:e.target.value.slice(0,1000)};save()};
  recall.onclick=e=>{const status=e.target.closest('[data-recall]')?.dataset.recall;if(status){state.recall[q.n]={...(state.recall[q.n]||{}),status};save();show()}};show();root.append(recall);
 }
 function openPractice(n){const q=QUESTIONS.find(q=>q.n===Number(n));if(!q||!CONFIG[q.n])return;learningState.revealed.add(q.n);learningState.filter='すべて';learningState.query='';learningState.onlyUnlearned=false;learningState.focus='all';document.querySelector('#searchInput').value='';document.querySelector('#onlyUnlearned').checked=false;document.querySelector('#questionFocus').value='all';saveLearning();renderLearning();const lab=document.getElementById(`lab-${q.n}`);if(lab){lab.open=true;lab.scrollIntoView({behavior:'smooth',block:'start'})}}
 document.querySelector('#openPractice').onclick=()=>openPractice(document.querySelector('#practiceSelect').value);
 return {KEY,enhanceQuestion,openPractice,practiceNumbers:Object.keys(CONFIG).map(Number),recallStatus:n=>state.recall[n]?.status,calculate:(n,p)=>CONFIG[n].calc(p)};
})();
