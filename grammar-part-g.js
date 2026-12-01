'use strict';
const practice = window.GRAMMAR_G;
const items = practice.items;
const byNumber = new Map(items.map(item => [item.number, item]));
const $ = id => document.getElementById(id);
const shuffled = values => {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};
window.scoreTrackingAvailable = false;
let order = [], responses = {}, locked = new Set(), checked = false;

function updateProgress() {
  const answered = Object.keys(responses).length;
  const identified = $('class-code').value.trim() && $('student-number').value.trim();
  $('progress').textContent = `${answered} / ${practice.total} answered`;
  $('check').disabled = checked || answered !== practice.total || !identified || !window.scoreTrackingAvailable;
  $('remaining').textContent = checked ? '' : answered < practice.total ? `${practice.total - answered} left` : !identified ? 'Enter class and student number' : window.scoreTrackingAvailable ? 'Ready to check!' : 'Connecting to score tracker…';
}
window.refreshCheckAvailability = updateProgress;
$('class-code').addEventListener('input', updateProgress);
$('student-number').addEventListener('input', updateProgress);

function render() {
  const container = $('cards'); container.replaceChildren();
  for (const number of order) {
    const item = byNumber.get(number);
    const assessed = checked || locked.has(number);
    const card = document.createElement('article'); card.className = 'card mcq-card';
    const label = document.createElement('span'); label.className = 'card-number'; label.textContent = 'QUESTION ' + number;
    const sentence = document.createElement('p'); sentence.className = 'sentence';
    const [before, after] = item.sentence.split('{{}}');
    const blank = document.createElement('strong'); blank.textContent = '________';
    sentence.append(document.createTextNode(before), blank, document.createTextNode(after));
    const options = document.createElement('div'); options.className = 'options';
    for (const [letter, word] of Object.entries(item.options)) {
      const button = document.createElement('button'); button.type = 'button';
      button.className = 'option' + (responses[number] === letter ? ' selected' : '');
      if (assessed && responses[number] === letter) button.classList.add(letter === item.answer ? 'correct' : 'incorrect');
      button.textContent = `${letter}. ${word}`;
      button.setAttribute('aria-pressed', responses[number] === letter ? 'true' : 'false');
      button.disabled = assessed;
      button.addEventListener('click', () => {
        if (assessed) return;
        responses[number] = letter;
        render();
      });
      options.append(button);
    }
    card.append(label, sentence, options); container.append(card);
  }
  $('retry').hidden = !checked;
  updateProgress();
}
function restart() {
  order = shuffled(items.map(item => item.number)).slice(0, practice.total);
  responses = {}; locked = new Set(); checked = false;
  $('result').hidden = true; render(); window.scrollTo(0, 0);
}
$('check').addEventListener('click', () => {
  if ($('check').disabled || checked) return;
  checked = true;
  const attemptedQuestions = [...order].sort((a, b) => a - b);
  const correctQuestions = attemptedQuestions.filter(number => responses[number] === byNumber.get(number).answer);
  const score = correctQuestions.length;
  render();
  const headline = document.createElement('strong'); headline.textContent = `Score ${score}/${practice.total}`;
  const message = document.createElement('p');
  message.textContent = score === practice.total ? 'Excellent! All answers are correct. Tap Restart for a new set.' : 'Tap Try Again to redo the incorrect questions. Correct answers stay in place.';
  $('result').replaceChildren(headline, message); $('result').hidden = false;
  $('result').focus(); $('result').scrollIntoView({block:'nearest'});
  window.dispatchEvent(new CustomEvent('grammar-g-score-ready', {detail:{
    exerciseId:practice.exerciseId, collection:practice.collection,
    classCode:$('class-code').value.trim(), studentNumber:$('student-number').value.trim(),
    score, total:practice.total, attemptedQuestions, correctQuestions
  }}));
});
$('retry').addEventListener('click', () => {
  if (!checked) return;
  if (order.every(number => responses[number] === byNumber.get(number).answer)) { restart(); return; }
  for (const number of order) {
    if (responses[number] === byNumber.get(number).answer) locked.add(number);
    else delete responses[number];
  }
  checked = false; $('result').hidden = true; render();
  const first = $('cards').querySelector('.option:not(:disabled)');
  if (first) { first.focus(); first.scrollIntoView({block:'center'}); }
});
$('restart').addEventListener('click', restart);
restart();
