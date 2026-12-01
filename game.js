const canvas = document.querySelector('#board');
const context = canvas.getContext('2d');
const scoreLabel = document.querySelector('#score');
const overlay = document.querySelector('#overlay');
const message = document.querySelector('#message');
const start = document.querySelector('#start');

const size = 20;
const cell = canvas.width / size;
const directions = {up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]};
const keys = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right'};
let snake, direction, nextDirection, apple, score, timer;

function sameCell([x, y], [otherX, otherY]) {
  return x === otherX && y === otherY;
}

function placeApple() {
  const free = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!snake.some(segment => sameCell(segment, [x, y]))) free.push([x, y]);
    }
  }
  return free[Math.floor(Math.random() * free.length)];
}

function draw() {
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      context.fillStyle = (x + y) % 2 ? '#202f25' : '#25372b';
      context.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  snake.forEach(([x, y], index) => {
    context.fillStyle = index === 0 ? '#d2fa96' : '#91c96b';
    context.fillRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4);
  });
  if (apple) {
    const [x, y] = apple;
    context.fillStyle = '#ff776b';
    context.beginPath();
    context.arc((x + .5) * cell, (y + .5) * cell, cell * .36, 0, 2 * Math.PI);
    context.fill();
  }
}

function reset() {
  snake = [[5, 10], [4, 10], [3, 10]];
  direction = directions.right;
  nextDirection = direction;
  score = 0;
  scoreLabel.textContent = score;
  apple = placeApple();
  draw();
}

function finish(text) {
  clearInterval(timer);
  timer = undefined;
  message.textContent = text;
  start.textContent = 'Rejouer';
  overlay.hidden = false;
  start.focus();
}

function tick() {
  direction = nextDirection;
  const [x, y] = snake[0];
  const head = [x + direction[0], y + direction[1]];
  const eats = sameCell(head, apple);
  const hitsWall = head.some(coordinate => coordinate < 0 || coordinate >= size);
  const body = eats ? snake : snake.slice(0, -1);

  if (hitsWall || body.some(segment => sameCell(segment, head))) {
    finish('Partie terminée');
    return;
  }

  snake.unshift(head);
  if (eats) {
    scoreLabel.textContent = ++score;
    apple = placeApple();
  } else {
    snake.pop();
  }
  draw();
  if (!apple) finish('Plateau rempli !');
}

function turn(name) {
  const candidate = directions[name];
  if (timer !== undefined && nextDirection === direction &&
      candidate[0] * direction[0] + candidate[1] * direction[1] === 0) {
    nextDirection = candidate;
  }
}

start.addEventListener('click', () => {
  reset();
  overlay.hidden = true;
  timer = setInterval(tick, 135);
});

document.addEventListener('keydown', event => {
  if (Object.hasOwn(keys, event.key)) {
    event.preventDefault();
    turn(keys[event.key]);
  }
});

document.querySelectorAll('[data-dir]').forEach(button => {
  button.addEventListener('click', () => turn(button.dataset.dir));
});

reset();
