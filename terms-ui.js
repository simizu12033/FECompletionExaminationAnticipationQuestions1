const termSearch = document.querySelector("#termSearch");
const termList = document.querySelector("#termList");
const termCount = document.querySelector("#termCount");
const termDialog = document.querySelector("#termDialog");
const termById = new Map(TERMS.map(term => [term.id, term]));

function normalizeTermQuery(value) {
  return value.normalize("NFKC").trim().toLowerCase();
}

function filterTerms() {
  if (!referencesAvailable()) return;
  const query = normalizeTermQuery(termSearch.value);
  const number = /^(?:問|q\s*)?\s*0*(\d+)\s*(?:問)?$/i.exec(query)?.[1];
  let count = 0;
  for (const item of termList.children) {
    const term = termById.get(item.dataset.termId);
    item.hidden = number
      ? !term.questions.includes(Number(number))
      : !normalizeTermQuery(`${term.term} ${term.meaning} ${term.trap}`).includes(query);
    if (!item.hidden) count += 1;
  }
  termCount.textContent = count ? `${count}件` : "該当する用語がありません。";
}

function linkProblemTerms(text, question) {
  const terms = TERMS.filter(term => term.questions.includes(question));
  const matches = new Map();
  for (const term of terms) {
    for (const phrase of term.inProblem ?? [term.term]) {
      if (text.includes(phrase)) matches.set(phrase, term.id);
    }
  }
  if (!matches.size) return esc(text);
  const phrases = [...matches.keys()].sort((a,b)=>b.length-a.length);
  const pattern = new RegExp(phrases.map(phrase=>phrase.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|"),"g");
  let result = "", previous = 0;
  for (const match of text.matchAll(pattern)) {
    const phrase = match[0];
    const id = esc(matches.get(phrase));
    result += esc(text.slice(previous,match.index));
    result += `<a class="inline-term" href="#term-${id}" data-inline-term="${id}">${esc(phrase)}</a>`;
    previous = match.index+phrase.length;
  }
  return result+esc(text.slice(previous));
}

function openTermInList(term) {
  termSearch.value = "";
  filterTerms();
  const item = document.getElementById(`term-${term.id}`);
  item.open = true;
  item.scrollIntoView({block:"start"});
  item.querySelector("summary").focus({preventScroll:true});
  history.replaceState(null,"",`#term-${term.id}`);
}

function syncTermAccess() {
  if (!referencesAvailable()) {
    termList.replaceChildren();
    termSearch.value="";
    termCount.textContent="";
    return;
  }
  if (termList.childElementCount) return;
  termList.innerHTML = TERMS.map(term => `<details id="term-${esc(term.id)}" data-term-id="${esc(term.id)}">
  <summary><strong>${esc(term.term)}</strong><span>問${term.q}</span></summary>
  <p>${esc(term.meaning)}</p>
  <p><strong>設問での使い方</strong> ${esc(term.trap)}</p>
  <a href="#q${term.q}" data-question-link="${term.q}">問${term.q}へ戻る</a>
</details>`).join("");
  filterTerms();
}
termSearch.addEventListener("input",filterTerms);

document.addEventListener("click",event=>{
  if (!referencesAvailable()) return;
  const link=event.target.closest("[data-inline-term], [data-term-ref]");
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const term=termById.get(link.dataset.inlineTerm ?? link.dataset.termRef);
  if (!term) return;
  event.preventDefault();
  if (link.hasAttribute("data-inline-term") && typeof termDialog.showModal === "function") {
    termDialog.querySelector("h2").textContent=term.term;
    termDialog.querySelector(".term-definition").textContent=term.meaning;
    termDialog.showModal();
  } else {
    openTermInList(term);
  }
});

function restoreTermAnchor() {
  if (!referencesAvailable() || !location.hash.startsWith("#term-")) return;
  const term=termById.get(location.hash.slice(6));
  if(term) openTermInList(term);
}
window.addEventListener("hashchange",restoreTermAnchor);
requestAnimationFrame(restoreTermAnchor);
