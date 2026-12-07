const byId = id => document.getElementById(id);
const canvas = byId('board');
const ctx = canvas.getContext('2d');
const start = byId('start');
const overlay = byId('overlay');
const buttons = [...document.querySelectorAll('[data-dir]')];
const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit'
});
const displayDate = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris', weekday: 'long', month: 'long', day: 'numeric'
});
const duration = 60_000;
const maxAttempts = 3;
const games = [
  {from: 1, to: 6, title: 'Tombe-cadeaux', help: 'Déplace le traîneau avec ← et → pour attraper les cadeaux.', controls: ['left', 'right'], create: fallingGifts},
  {from: 7, to: 7, title: 'Le Père Noël contre les cadeaux', help: 'Déplace-toi avec ← et →. Maintiens Espace pour lancer des boules de Noël sur les cadeaux.', controls: ['left', 'right', 'fire'], create: giftPatrol},
  {from: 8, to: 8, title: 'Pong des neiges', help: 'Déplace la raquette de gauche avec ↑ et ↓. Marque en dépassant la raquette adverse.', controls: ['up', 'down'], create: festivePong}
];
const keys = new Map([
  ['ArrowLeft', 'left'], ['ArrowRight', 'right'], ['ArrowUp', 'up'], ['ArrowDown', 'down'], [' ', 'fire']
]);
const keyboard = new Set();
const pointers = new Map();
const snow = Array.from({length: 55}, () => [between(0, width), between(0, height), between(.6, 2)]);
let storageAvailable = true;
let today;
let round;
let starting = false;
const profileKey = 'avent-players-v1';
const playerSelect = byId('player');
let selectedPlayer = '';

function profiles() {
  try {
    return JSON.parse(localStorage.getItem(profileKey)) ?? [];
  } catch {
    storageAvailable = false;
    return [];
  }
}

function playerRecordKey(day, player) {
  return day + ':' + player;
}

function refreshPlayers() {
  const names = profiles();
  if (!names.includes(selectedPlayer)) selectedPlayer = names[0] ?? '';
  playerSelect.replaceChildren(new Option('Choisir un joueur', ''));
  for (const name of names) playerSelect.add(new Option(name, name));
  playerSelect.value = selectedPlayer;
  playerSelect.disabled = Boolean(round) || starting;
  byId('player-name').disabled = Boolean(round) || starting;
  byId('player-form').querySelector('button').disabled = Boolean(round) || starting;
}

function refreshLeaderboard() {
  const entries = profiles().map(name => ({
    name, ...readRecord(playerRecordKey(today.key, name))
  })).filter(entry => entry.attempts > 0);
  entries.sort((a, b) => b.best - a.best || a.name.localeCompare(b.name, 'fr'));
  const results = byId('results');
  results.replaceChildren();
  if (!entries.length) {
    const cell = results.insertRow().insertCell();
    cell.colSpan = 3;
    cell.textContent = 'Aucun essai aujourd’hui.';
    return;
  }
  for (const entry of entries) {
    const row = results.insertRow();
    for (const value of [entry.name, entry.best, entry.attempts]) row.insertCell().textContent = value;
  }
}

byId('player-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (round || starting) return;
  const input = byId('player-name');
  const name = input.value.trim().normalize('NFC');
  if (!name) return;

  function addPlayer() {
    const names = profiles();
    selectedPlayer = names.find(player => player.toLocaleLowerCase('fr') === name.toLocaleLowerCase('fr')) ?? name;
    if (!names.includes(selectedPlayer)) {
      try {
        localStorage.setItem(profileKey, JSON.stringify([...names, selectedPlayer]));
      } catch {
        storageAvailable = false;
      }
    }
  }

  if (navigator.locks) await navigator.locks.request(profileKey, addPlayer);
  else addPlayer();
  input.value = '';
  byId('score').textContent = '0';
  refresh();
});

playerSelect.addEventListener('change', () => {
  selectedPlayer = playerSelect.value;
  byId('score').textContent = '0';
  byId('time').textContent = '1:00';
  refresh();
});

function getDay(now = new Date()) {
  const parts = Object.fromEntries(dateFormat.formatToParts(now).map(({type, value}) => [type, value]));
  const day = Number(parts.day);
  return {
    key: 'avent-v1:' + [parts.year, parts.month, parts.day].join('-'),
    label: displayDate.format(now),
    game: parts.month === '12' ? games.find(game => game.from <= day && day <= game.to) : undefined
  };
}

function readRecord(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? {attempts: 0, best: 0};
  } catch {
    storageAvailable = false;
    return {attempts: 0, best: 0};
  }
}

function updateRecord(key, change) {
  function write() {
    const record = readRecord(key);
    if (!storageAvailable || !change(record)) return false;
    try {
      localStorage.setItem(key, JSON.stringify(record));
      return true;
    } catch {
      storageAvailable = false;
      return false;
    }
  }
  return navigator.locks ? navigator.locks.request(key, write) : Promise.resolve(write());
}

function draw(game) {
  ctx.fillStyle = '#142820';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#739a89';
  snow.forEach(([x, y, r]) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });
  game?.draw(ctx);
}

function refresh() {
  const currentDay = getDay();
  if (round && currentDay.key !== round.day) return;
  if (today && currentDay.key !== today.key) {
    byId('time').textContent = '1:00';
    byId('score').textContent = '0';
    draw();
  }
  today = currentDay;
  refreshPlayers();
  refreshLeaderboard();
  const record = readRecord(playerRecordKey(today.key, selectedPlayer));
  byId('date').textContent = today.label;
  byId('best').textContent = record.best;
  byId('tries').textContent = Math.max(0, maxAttempts - record.attempts);
  byId('help').textContent = today.game?.help ?? 'Les mini-jeux disponibles sont programmés du 1 au 8 décembre.';
  byId('controls').hidden = !today.game;
  buttons.forEach(button => { button.hidden = !today.game?.controls.includes(button.dataset.dir); });
  if (round) return;

  start.hidden = !today.game || !selectedPlayer || !storageAvailable || record.attempts >= maxAttempts;
  start.textContent = record.attempts ? 'Rejouer' : 'Jouer';
  byId('message').textContent = !storageAvailable ? 'Le stockage du navigateur est indisponible'
    : today.game ? (record.attempts >= maxAttempts ? 'Trois essais joués aujourd’hui' : today.game.title)
    : 'Aucun jeu programmé aujourd’hui';
  overlay.hidden = false;
}

function earn(points) {
  round.score += points;
  byId('score').textContent = round.score;
  const {key, day, score} = round;
  void updateRecord(key, record => {
    if (score <= record.best) return false;
    record.best = score;
    return true;
  }).then(() => {
    if (getDay().key !== day) return;
    if (playerRecordKey(day, selectedPlayer) === key) byId('best').textContent = readRecord(key).best;
    refreshLeaderboard();
  });
}

function frame(now) {
  if (now >= round.end) {
    round = undefined;
    keyboard.clear();
    pointers.clear();
    byId('time').textContent = '0:00';
    refresh();
    return;
  }
  const elapsed = Math.max(0, Math.min(.05, (now - round.last) / 1000));
  round.last = now;
  const remaining = Math.ceil((round.end - now) / 1000);
  byId('time').textContent = remaining === 60 ? '1:00' : '0:' + String(remaining).padStart(2, '0');
  round.game.step(elapsed, new Set([...keyboard, ...pointers.values()]), earn);
  draw(round.game);
  requestAnimationFrame(frame);
}

start.addEventListener('click', async () => {
  if (starting || round) return;
  refresh();
  if (start.hidden) return;
  starting = true;
  try {
    refreshPlayers();
    const {game, key: day} = today;
    const key = playerRecordKey(day, selectedPlayer);
    const accepted = await updateRecord(key, record => {
      if (getDay().key !== day || record.attempts >= maxAttempts) return false;
      record.attempts++;
      return true;
    });
    if (!accepted) {
      refresh();
      return;
    }
    const now = performance.now();
    round = {key, day, game: game.create(), score: 0, last: now, end: now + duration};
    byId('score').textContent = '0';
    byId('time').textContent = '1:00';
    refresh();
    overlay.hidden = true;
    requestAnimationFrame(frame);
  } finally {
    starting = false;
    refreshPlayers();
  }
});

document.addEventListener('keydown', event => {
  const action = keys.get(event.key);
  if (!round || !action || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  keyboard.add(action);
});
document.addEventListener('keyup', event => keyboard.delete(keys.get(event.key)));
window.addEventListener('blur', () => { keyboard.clear(); pointers.clear(); });
window.addEventListener('storage', () => refresh());
buttons.forEach(button => {
  button.addEventListener('pointerdown', event => {
    button.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, button.dataset.dir);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(event, pointer => pointers.delete(pointer.pointerId));
  }
});
setInterval(() => {
  if (!round && getDay().key !== today.key) refresh();
}, 1000);
draw();
refresh();
