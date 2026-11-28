const qs=selector=>document.querySelector(selector);
const revealed=new Set();
const reviewFilter={field:"すべて",query:"",focus:"all",onlyUnlearned:false};
const fields=["すべて",...new Set(QUESTIONS.map(q=>q.field))];
const attemptNumber=()=>currentAttempt()==="first"?1:2;
const understood=n=>assignment.understood.includes(n);

function visible(q) {
  if(!referencesAvailable())return true;
  if(reviewFilter.field!=="すべて"&&q.field!==reviewFilter.field)return false;
  if(reviewFilter.onlyUnlearned&&understood(q.n))return false;
  if(reviewFilter.focus==="wrong"&&isCorrect(q))return false;
  if(reviewFilter.focus==="recall"&&FEStudy.recallStatus(q.n)!=="again")return false;
  const query=reviewFilter.query.trim().normalize("NFKC").toLowerCase();
  if(/^\d+$/.test(query))return q.n===Number(query);
  return !query || [q.title,q.field,q.prompt,...Object.values(q.options)].join(" ").toLowerCase().includes(query);
}

function resetReviewFilter() {
  Object.assign(reviewFilter,{field:"すべて",query:"",focus:"all",onlyUnlearned:false});
  qs("#searchInput").value="";
  qs("#questionFocus").value="all";
  qs("#onlyUnlearned").checked=false;
  updateFilterButtons();
}

function updateFilterButtons() {
  qs("#filters").querySelectorAll("button").forEach(button=>{
    const selected=button.dataset.field===reviewFilter.field;
    button.classList.toggle("active",selected);
    button.setAttribute("aria-pressed",String(selected));
  });
}

function renderExplanation(node,q) {
  const button=node.querySelector(".explain-toggle");
  const panel=node.querySelector(".review-content");
  panel.id=`explanation-${q.n}`;
  button.hidden=false;
  button.setAttribute("aria-controls",panel.id);
  const update=()=>{
    const open=revealed.has(q.n);
    panel.hidden=!open;
    node.classList.toggle("explanation-open",open);
    button.setAttribute("aria-expanded",String(open));
    button.textContent=open?"図解・手順を閉じる":"解説表示（図解・手順）";
  };
  button.onclick=()=>{
    if(!referencesAvailable())return;
    if(revealed.has(q.n))revealed.delete(q.n);
    else revealed.add(q.n);
    update();
  };
  update();
  node.querySelector(".answer-strip strong").textContent=q.accepted.join("・");
  node.querySelector(".answer-strip p").textContent=q.answerText;
  renderSolution(node,q);
  const note=node.querySelector(".answer-note");
  note.textContent=q.note;
  note.hidden=!q.note;
  node.querySelector(".related-topic").innerHTML=TERMS.filter(term=>term.questions.includes(q.n)).map(term=>
    `<a href="#termLearning" data-term-ref="${esc(term.id)}">${esc(term.term)}</a>`
  ).join("");
  FEStudy.enhanceQuestion(node,q);
}

function renderQuestions() {
  const review=referencesAvailable();
  const fragment=document.createDocumentFragment();
  for(const q of QUESTIONS.filter(visible)) {
    const node=qs("#questionTemplate").content.firstElementChild.cloneNode(true);
    node.id=`q${q.n}`;
    node.querySelector("h2").textContent=`問${q.n}`;
    const meta=node.querySelector(".meta");
    meta.hidden=!review;
    meta.textContent=q.field;
    const prompt=node.querySelector(".problem-text");
    if(review)prompt.innerHTML=linkProblemTerms(q.prompt,q.n);
    else prompt.textContent=q.prompt;
    node.querySelector(".problem-options").innerHTML=Object.entries(q.options).map(([label,text])=>
      `<li><b>${esc(label)}</b><span>${esc(text)}</span></li>`
    ).join("");
    const problemNotes={
      9:"この設問ではキャッシュミス時のアクセス時間を60ナノ秒とします。",
      11:q.note,
      16:"原本で欠けていた否定を NOT で表しています。",
      41:q.note
    };
    if([9,11,16,41].includes(q.n)) {
      const note=node.querySelector(".problem-note");
      note.textContent=problemNotes[q.n];
      note.hidden=false;
    }
    for(const input of node.querySelectorAll(".answer-input input")) {
      input.name=`answer-${q.n}`;
      input.checked=currentAnswers()[q.n]===input.value;
      input.disabled=review;
      input.onchange=()=>{
        if(referencesAvailable())return;
        currentAnswers()[q.n]=input.value;
        saveAssignment();
        updateAnswerProgress();
        renderLearningMap();
      };
    }
    const check=node.querySelector(".understand-check");
    check.hidden=!review;
    if(review) {
      const result=node.querySelector(".result-line");
      const ok=isCorrect(q);
      result.classList.add(ok?"correct":"wrong");
      result.textContent=`第${attemptNumber()}回 ${ok?"正解":"不正解"}（あなたの回答 ${currentAnswers()[q.n]}）`;
      check.querySelector("input").checked=understood(q.n);
      node.classList.toggle("understood",understood(q.n));
      check.onchange=event=>{
        const checked=event.target.checked;
        assignment.understood=assignment.understood.filter(n=>n!==q.n);
        if(checked)assignment.understood.push(q.n);
        saveAssignment();
        if(reviewFilter.onlyUnlearned)renderQuestions();
        else {
          node.classList.toggle("understood",checked);
          renderLearningMap();
        }
      };
      renderExplanation(node,q);
    } else {
      node.querySelector(".review-content").remove();
      node.querySelector(".explain-toggle").remove();
      node.querySelector(".result-line").hidden=true;
    }
    fragment.appendChild(node);
  }
  qs("#emptyState").hidden=fragment.childElementCount!==0;
  qs("#questions").replaceChildren(fragment);
  renderLearningMap();
}

function renderLearningMap() {
  const review=referencesAvailable();
  qs("#questionMap").innerHTML=QUESTIONS.filter(visible).map(q=>{
    const style=review?(isCorrect(q)?"correct":"wrong"):currentAnswers()[q.n]?"answered":"";
    return `<a href="#q${q.n}" class="${style}">${q.n}</a>`;
  }).join("");
}

function updateAnswerProgress() {
  const result=assignment.results[currentAttempt()];
  const count=result?result.correct:answeredCount();
  const label=`第${attemptNumber()}回`;
  qs("#progressText").textContent=`${label} ${result?"正答":"回答"} ${count} / 60`;
  qs("#progressBar").style.width=`${count/QUESTIONS.length*100}%`;
  if(result)return;
  qs("#phaseMessage").textContent=`${label}は全60問に回答すると採点できます。解答中は正答・解説・用語を表示しません。`;
  document.querySelectorAll("[data-exam-message]").forEach(message=>{
    message.textContent=count===QUESTIONS.length?"全60問に回答しました。採点できます。":`${label}　回答済み ${count} / 60問`;
  });
  document.querySelectorAll('[data-action="submit"]').forEach(button=>{
    button.textContent=`${label}を採点する`;
    button.disabled=count!==QUESTIONS.length;
  });
}

function renderResult(attempt) {
  const card=qs(attempt==="first"?"#firstResult":"#secondResult");
  const result=assignment.results[attempt];
  card.hidden=!result||!referencesAvailable();
  if(card.hidden)return;
  const content=qs("#captureTemplate").content.cloneNode(true);
  content.querySelector("h2").textContent=attempt==="first"?"第1回結果":"第2回結果";
  const identifier=content.querySelector(".capture-id");
  identifier.hidden=!assignment.studentId;
  identifier.textContent=`学籍番号 ${assignment.studentId}`;
  const date=new Intl.DateTimeFormat("ja-JP",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Tokyo"});
  content.querySelector(".capture-time").textContent=`採点日時 ${date.format(new Date(result.gradedAt))}（日本時間）`;
  content.querySelector(".capture-score").textContent=`${result.correct} / 60問正解（${Math.round(result.correct/60*100)}%）`;
  content.querySelector(".capture-benchmark").textContent=result.correct>=36?"模擬試験の目安（36問）に到達":`模擬試験の目安まであと${36-result.correct}問`;
  for (const [field,score] of Object.entries(result.fields)) {
    const item=document.createElement("li");
    item.textContent=`${field} ${score.correct} / ${score.total}`;
    content.querySelector(".capture-fields").append(item);
  }
  if(attempt==="second") {
    const difference=result.correct-assignment.results.first.correct;
    const line=content.querySelector(".capture-change");
    line.hidden=false;
    line.textContent=`第1回 ${assignment.results.first.correct}問 → 第2回 ${result.correct}問（${difference===0?"増減なし":`${difference>0?"+":""}${difference}問`}）`;
  }
  card.replaceChildren(content);
}

function renderStage() {
  const review=referencesAvailable();
  document.body.classList.toggle("review-mode",review);
  document.querySelectorAll("[data-reference],#reviewToolbar").forEach(element=>element.hidden=!review);
  document.querySelectorAll("[data-exam-controls]").forEach(element=>element.hidden=review);
  qs("#assignmentResults").hidden=!review;
  qs("#resultShortcut").hidden=!review;
  qs("#resultShortcut").hash=assignment.phase==="complete"?"secondResult":"firstResult";
  qs("#studentLabel").hidden=assignment.phase!=="first";
  qs("#studentId").value=assignment.studentId;
  qs("#startSecond").hidden=assignment.phase!=="study";
  qs("#reviewMistakes").hidden=!review;
  qs("#reviewMistakes").textContent=`第${attemptNumber()}回の誤答を復習`;
  qs("#listTitle").textContent=review?`第${attemptNumber()}回の復習`:`第${attemptNumber()}回の問題`;
  if(assignment.phase==="study")qs("#phaseMessage").textContent="第1回結果を撮影し、解説や用語で復習してください。準備ができたら第2回に進みます。";
  if(assignment.phase==="complete")qs("#phaseMessage").textContent="第2回の採点が終了しました。第1回と第2回の結果をそれぞれ撮影して提出してください。";
  const steps=["first","study","second","complete"];
  document.querySelectorAll("[data-step]").forEach(step=>{
    const active=step.dataset.step===assignment.phase;
    step.classList.toggle("active",active);
    step.classList.toggle("finished",steps.indexOf(step.dataset.step)<steps.indexOf(assignment.phase));
    if(active)step.setAttribute("aria-current","step");
    else step.removeAttribute("aria-current");
  });
  syncTermAccess();
  renderResult("first");
  renderResult("second");
  renderQuestions();
  updateAnswerProgress();
}

function closeReferences() {
  const dialog=qs("#termDialog");
  if(dialog.open)dialog.close();
  qs("#practicePanel").replaceChildren();
  revealed.clear();
  resetReviewFilter();
}

function goTo(element) {
  if(!element)return;
  element.scrollIntoView({block:"start",behavior:"instant"});
  if(element.tabIndex===-1)element.focus({preventScroll:true});
}

function initLearning() {
  qs("#filters").innerHTML=fields.map(field=>`<button type="button" data-field="${esc(field)}">${esc(field)}</button>`).join("");
  updateFilterButtons();
  qs("#filters").onclick=event=>{
    const field=event.target.closest("button")?.dataset.field;
    if(!field)return;
    reviewFilter.field=field;
    updateFilterButtons();
    renderQuestions();
  };
  qs("#searchInput").oninput=event=>{reviewFilter.query=event.target.value.replace(/^問/,"");renderQuestions();};
  qs("#questionFocus").onchange=event=>{reviewFilter.focus=event.target.value;renderQuestions();};
  qs("#onlyUnlearned").onchange=event=>{reviewFilter.onlyUnlearned=event.target.checked;renderQuestions();};
  qs("#reviewMistakes").onclick=()=>{
    resetReviewFilter();
    reviewFilter.focus="wrong";
    qs("#questionFocus").value="wrong";
    renderQuestions();
  };
  document.addEventListener("click",event=>{
    const id=event.target.closest("[data-question-link]")?.dataset.questionLink;
    if(!id||!referencesAvailable()||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    if(document.getElementById(`q${id}`))return;
    resetReviewFilter();
    renderQuestions();
  });
  qs("#studentId").oninput=event=>{
    if(assignment.phase!=="first")return;
    assignment.studentId=event.target.value.trim();
    saveAssignment();
  };
  qs("#startSecond").onclick=()=>{
    if(assignment.phase!=="study")return;
    if(!confirm("第2回を始めますか？ 開始すると、60問を採点するまで解説・用語は閉じます。"))return;
    if(!startSecondAttempt())return;
    closeReferences();
    renderStage();
    goTo(qs("#q1"));
  };
  document.querySelectorAll('[data-action="unanswered"]').forEach(button=>button.onclick=()=>{
    const next=QUESTIONS.find(q=>!currentAnswers()[q.n]);
    if(next&&!referencesAvailable())goTo(qs(`#q${next.n}`));
  });
  document.querySelectorAll('[data-action="submit"]').forEach(button=>button.onclick=()=>{
    if(referencesAvailable()||answeredCount()!==QUESTIONS.length)return;
    qs("#confirmTitle").textContent=`第${attemptNumber()}回の60問を採点しますか？`;
    qs("#confirmMessage").textContent="採点すると、この回の回答と結果が確定します。";
    qs("#confirmDialog").showModal();
  });
  qs("#cancelSubmit").onclick=()=>qs("#confirmDialog").close();
  qs("#confirmSubmit").onclick=()=>{
    if(!gradeAttempt())return;
    qs("#confirmDialog").close();
    closeReferences();
    renderStage();
    goTo(qs(assignment.phase==="study"?"#firstResult":"#secondResult"));
  };
  document.querySelectorAll('[data-action="reset"]').forEach(button=>button.onclick=()=>{
    if(!confirm("第1回・第2回の回答、結果、学習メモを削除し、最初からやり直しますか？"))return;
    storage.removeItem(ASSIGNMENT_KEY);
    storage.removeItem(FEStudy.KEY);
    location.reload();
  });
  renderStage();
  if(/^#q\d+$/.test(location.hash))requestAnimationFrame(()=>goTo(document.getElementById(location.hash.slice(1))));
}
initLearning();
