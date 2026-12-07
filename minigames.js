const width = 480;
const height = 400;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const between = (min, max) => min + Math.random() * (max - min);
const axis = (input, negative, positive) => Number(input.has(positive)) - Number(input.has(negative));

function gift(ctx, x, y, color, size = 25) {
  ctx.fillStyle = color;
  ctx.fillRect(x - size / 2, y - size / 2, size, size);
  ctx.fillStyle = '#ffcb82';
  ctx.fillRect(x - 2, y - size / 2 - 3, 4, size + 3);
  ctx.fillRect(x - size / 2, y - 4, size, 4);
}

function ornament(ctx, x, y, color, radius) {
  ctx.fillStyle = '#ffcb82';
  ctx.fillRect(x - 3, y - radius - 4, 6, 5);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function fallingGifts() {
  let x = width / 2;
  let delay = 0;
  let elapsed = 0;
  let gifts = [];
  return {
    step(dt, input, earn) {
      elapsed += dt;
      x = clamp(x + axis(input, 'left', 'right') * 335 * dt, 35, width - 35);
      delay -= dt;
      if (delay <= 0) {
        gifts.push({x: between(20, width - 20), y: -15, speed: between(95, 155) + elapsed * 1.7});
        delay = .63;
      }
      gifts = gifts.filter(item => {
        item.y += item.speed * dt;
        if (Math.abs(item.x - x) < 44 && Math.abs(item.y - 360) < 18) {
          earn(1);
          return false;
        }
        return item.y < height + 20;
      });
    },
    draw(ctx) {
      gifts.forEach((item, index) => gift(ctx, item.x, item.y, index % 2 ? '#579d88' : '#db5e64'));
      ctx.fillStyle = '#a93149';
      ctx.fillRect(x - 34, 354, 68, 15);
      ctx.fillStyle = '#ffcb82';
      ctx.fillRect(x - 39, 373, 78, 4);
    }
  };
}

function drawSanta(ctx, x, y) {
  function circle(cx, cy, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#db414e';
  ctx.fillRect(x - 15, y + 7, 30, 18);
  ctx.fillStyle = '#472b29';
  ctx.fillRect(x - 15, y + 18, 30, 5);
  ctx.fillStyle = '#ffcb82';
  ctx.fillRect(x - 3, y + 17, 6, 7);
  circle(x, y, 12, '#ffc79b');
  circle(x, y + 6, 9, '#fff5e3');
  circle(x - 4, y - 2, 1.4, '#322622');
  circle(x + 4, y - 2, 1.4, '#322622');
  ctx.fillStyle = '#db414e';
  ctx.beginPath();
  ctx.moveTo(x - 13, y - 7);
  ctx.lineTo(x + 8, y - 23);
  ctx.lineTo(x + 16, y - 7);
  ctx.fill();
  ctx.fillStyle = '#fff5e3';
  ctx.fillRect(x - 13, y - 10, 26, 5);
  circle(x + 9, y - 22, 4, '#fff5e3');
}

function giftPatrol() {
  let x = width / 2;
  let wave = 0;
  let cooldown = 0;
  let shots = [];
  let targets = [];
  return {
    step(dt, input, earn) {
      x = clamp(x + axis(input, 'left', 'right') * 310 * dt, 20, width - 20);
      wave -= dt;
      cooldown -= dt;
      if (wave <= 0) {
        for (let i = 0; i < 6; i++) {
          const base = 55 + i * 74;
          targets.push({base, x: base, y: -20, phase: i, age: 0});
        }
        wave = 3.2;
      }
      if (input.has('fire') && cooldown <= 0) {
        shots.push({x, y: 344});
        cooldown = .24;
      }
      targets.forEach(target => {
        target.age += dt;
        target.y += 75 * dt;
        target.x = target.base + 23 * Math.sin(target.age * 2 + target.phase);
      });
      shots = shots.filter(shot => {
        shot.y -= 410 * dt;
        const hit = targets.findIndex(target => Math.hypot(target.x - shot.x, target.y - shot.y) < 17);
        if (hit === -1) return shot.y > 0;
        targets.splice(hit, 1);
        earn(1);
        return false;
      });
      targets = targets.filter(target => target.y < 380);
    },
    draw(ctx) {
      targets.forEach(target => gift(ctx, target.x, target.y, target.phase % 2 ? '#579d88' : '#db5e64'));
      shots.forEach(shot => ornament(ctx, shot.x, shot.y, '#ffcb82', 6));
      drawSanta(ctx, x, 360);
    }
  };
}

function festivePong() {
  const paddle = 72;
  let player = height / 2;
  let rival = height / 2;
  let ball;

  function serve() {
    ball = {x: width / 2, y: height / 2, vx: -255, vy: between(-150, 150)};
  }

  serve();
  return {
    step(dt, input, earn) {
      player = clamp(player + axis(input, 'up', 'down') * 360 * dt, paddle / 2, height - paddle / 2);
      rival = clamp(rival + clamp(ball.y - rival, -145 * dt, 145 * dt), paddle / 2, height - paddle / 2);
      const oldX = ball.x;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      if (ball.y <= 8 || ball.y >= height - 8) {
        ball.y = clamp(ball.y, 8, height - 8);
        ball.vy *= -1;
      }
      if (oldX >= 34 && ball.x < 34 && Math.abs(ball.y - player) <= paddle / 2 + 8) {
        ball.x = 34;
        ball.vx = Math.min(415, Math.abs(ball.vx) + 22);
        ball.vy = (ball.y - player) * 7;
      }
      if (oldX <= 446 && ball.x > 446 && Math.abs(ball.y - rival) <= paddle / 2 + 8) {
        ball.x = 446;
        ball.vx = -Math.min(415, Math.abs(ball.vx) + 22);
        ball.vy = (ball.y - rival) * 6;
      }
      if (ball.x > width + 8) {
        earn(1);
        serve();
      } else if (ball.x < -8) {
        serve();
      }
    },
    draw(ctx) {
      for (let y = 10; y < height; y += 24) {
        ctx.fillStyle = '#365747';
        ctx.fillRect(width / 2 - 1, y, 2, 12);
      }
      [[18, player, '#db5e64'], [450, rival, '#579d88']].forEach(([x, y, color]) => {
        ctx.fillStyle = color;
        ctx.fillRect(x, y - paddle / 2, 12, paddle);
        ctx.fillStyle = '#f7f5e8';
        for (let i = 7; i < paddle; i += 13) ctx.fillRect(x, y - paddle / 2 + i, 12, 4);
      });
      ornament(ctx, ball.x, ball.y, '#ffcb82', 8);
    }
  };
}
