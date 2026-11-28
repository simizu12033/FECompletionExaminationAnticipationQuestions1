const ASSIGNMENT_KEY="fe-completion-20261213-classroom-v1";
const ATTEMPTS=["first","second"];

function blankAssignment() {
  return {phase:"first",studentId:"",answers:{first:{},second:{}},results:{},understood:[]};
}

const assignment=readJSON(ASSIGNMENT_KEY,null) ?? blankAssignment();
const saveAssignment=()=>storage.setItem(ASSIGNMENT_KEY,JSON.stringify(assignment));
const referencesAvailable=()=>assignment.phase==="study"||assignment.phase==="complete";
const currentAttempt=()=>assignment.phase==="second"||assignment.phase==="complete"?"second":"first";
const currentAnswers=()=>assignment.answers[currentAttempt()];
const answeredCount=()=>QUESTIONS.filter(q=>Object.hasOwn(q.options,currentAnswers()[q.n])).length;
const isCorrect=(q,attempt=currentAttempt())=>q.accepted.includes(assignment.answers[attempt][q.n]);

function gradeAttempt() {
  if(!ATTEMPTS.includes(assignment.phase)||answeredCount()!==QUESTIONS.length)return false;
  const attempt=currentAttempt();
  const fields={};
  let correct=0;
  for(const q of QUESTIONS) {
    const group=fields[q.field]??={correct:0,total:0};
    group.total++;
    if(isCorrect(q,attempt)) {
      correct++;
      group.correct++;
    }
  }
  assignment.results[attempt]={correct,fields,gradedAt:new Date().toISOString()};
  assignment.phase=attempt==="first"?"study":"complete";
  saveAssignment();
  return true;
}

function startSecondAttempt() {
  if(assignment.phase!=="study")return false;
  assignment.phase="second";
  saveAssignment();
  return true;
}
