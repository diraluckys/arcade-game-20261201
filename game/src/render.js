// All drawing, no rules in it: the starfield, the pulsing star, the ring, the
// drifters, the harvester ship, the sparks, the HUD and the title, pause and
// game-over screens. The canvas is scaled to fit the 1280x720 logical field,
// so the game looks the same at any window size.
import { CENTRE, FIELD, FONT, PALETTE, RING, SHIP } from './config.js';
import { KIND_COMET, KIND_MOTE, KIND_SHARD } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

function hearts(lives) {
  return '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives));
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || FIELD.width;
    const height = canvas.clientHeight || FIELD.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, (canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
  }

  function drawBackground(state, time) {
    const sky = ctx.createRadialGradient(CENTRE.x, CENTRE.y, 60, CENTRE.x, CENTRE.y, 760);
    sky.addColorStop(0, PALETTE.deep);
    sky.addColorStop(0.55, '#0a0f26');
    sky.addColorStop(1, PALETTE.backdrop);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Nebula blobs: two soft, still clouds that keep the black from going flat.
    for (const [x, y, r, colour] of [
      [220, 150, 260, 'rgba(77, 111, 209, 0.10)'],
      [1060, 580, 300, 'rgba(255, 215, 94, 0.06)'],
      [1050, 130, 220, 'rgba(255, 77, 109, 0.05)'],
    ]) {
      const blob = ctx.createRadialGradient(x, y, 0, x, y, r);
      blob.addColorStop(0, colour);
      blob.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = blob;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (const star of state.stars) {
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(time * star.speed + star.twinkle));
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = PALETTE.star;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawStar(state, time) {
    const pulse = 1 + 0.05 * Math.sin(time * 2.2) + state.centrePulse * 0.002;
    const glow = ctx.createRadialGradient(CENTRE.x, CENTRE.y, 0, CENTRE.x, CENTRE.y, 150);
    glow.addColorStop(0, 'rgba(255, 224, 130, 0.85)');
    glow.addColorStop(0.35, 'rgba(255, 183, 77, 0.35)');
    glow.addColorStop(1, 'rgba(255, 183, 77, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(CENTRE.x - 150, CENTRE.y - 150, 300, 300);
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, 44 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd75e';
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, 34 * pulse, 0, Math.PI * 2);
    ctx.fill();
    // Corona spikes: eight short rays that slowly turn.
    ctx.strokeStyle = 'rgba(255, 215, 94, 0.55)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + time * 0.12;
      const r0 = 48 * pulse;
      const r1 = 62 * pulse + 6 * Math.sin(time * 2 + i);
      ctx.beginPath();
      ctx.moveTo(CENTRE.x + Math.cos(a) * r0, CENTRE.y + Math.sin(a) * r0);
      ctx.lineTo(CENTRE.x + Math.cos(a) * r1, CENTRE.y + Math.sin(a) * r1);
      ctx.stroke();
    }
  }

  function drawRings(state) {
    ctx.strokeStyle = PALETTE.ring;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, RING.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(77, 111, 209, 0.35)';
    ctx.setLineDash([4, 10]);
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, RING.inner, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, RING.outer, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // The ship's catch zone: a bright arc on the ring, so the eye knows where to look.
    ctx.strokeStyle = 'rgba(95, 232, 255, 0.85)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, RING.radius, state.ship.angle - SHIP.catchArc, state.ship.angle + SHIP.catchArc);
    ctx.stroke();
  }

  function drawDrifter(item, time) {
    const x = CENTRE.x + Math.cos(item.angle) * item.radius;
    const y = CENTRE.y + Math.sin(item.angle) * item.radius;
    // A faint guide line from the drifter toward the star: the player reads
    // where it is going before it gets there.
    ctx.strokeStyle = item.kind === KIND_SHARD ? 'rgba(255, 77, 109, 0.20)' : 'rgba(255, 215, 94, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(CENTRE.x + Math.cos(item.angle) * (RING.inner - 30), CENTRE.y + Math.sin(item.angle) * (RING.inner - 30));
    ctx.lineTo(x, y);
    ctx.stroke();
    if (item.kind === KIND_MOTE) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 26);
      glow.addColorStop(0, 'rgba(255, 215, 94, 0.9)');
      glow.addColorStop(1, 'rgba(255, 215, 94, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 26, y - 26, 52, 52);
      ctx.fillStyle = PALETTE.moteCore;
      ctx.beginPath();
      ctx.arc(x, y, 9 + 2 * Math.sin(time * 5 + item.angle), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.mote;
      ctx.beginPath();
      ctx.arc(x, y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.moteCore;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === KIND_COMET) {
      ctx.strokeStyle = PALETTE.comet;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      const tail = 46;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(item.angle) * tail * (item.fromOutside ? -1 : 1), y - Math.sin(item.angle) * tail * (item.fromOutside ? -1 : 1));
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.fillStyle = '#fffbe8';
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.mote;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Void shard: a spinning spiked shard, red on dark, impossible to miss.
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 30);
      glow.addColorStop(0, 'rgba(255, 77, 109, 0.55)');
      glow.addColorStop(1, 'rgba(255, 77, 109, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 30, y - 30, 60, 60);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(item.spin * 2);
      ctx.fillStyle = PALETTE.shard;
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const r = i % 2 === 0 ? 18 : 8;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.shardCore;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawShip(state, time) {
    const angle = state.ship.angle;
    const x = CENTRE.x + Math.cos(angle) * RING.radius;
    const y = CENTRE.y + Math.sin(angle) * RING.radius;
    const blink = state.ship.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
    const dashing = state.ship.dashTime > 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);
    if (!blink) {
      if (dashing) {
        const flame = ctx.createRadialGradient(0, 14, 0, 0, 14, 34);
        flame.addColorStop(0, 'rgba(95, 232, 255, 0.9)');
        flame.addColorStop(1, 'rgba(95, 232, 255, 0)');
        ctx.fillStyle = flame;
        ctx.beginPath();
        ctx.arc(0, 14, 34, 0, Math.PI * 2);
        ctx.fill();
      }
      // Harvester: a wedge nose-out, twin fins, a gold scoop and a cyan cockpit.
      ctx.fillStyle = PALETTE.shipDark;
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(15, 12);
      ctx.lineTo(6, 8);
      ctx.lineTo(-6, 8);
      ctx.lineTo(-15, 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.ship;
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(10, 10);
      ctx.lineTo(-10, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.mote;
      ctx.beginPath();
      ctx.arc(0, -8, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0a2a3a';
      ctx.beginPath();
      ctx.arc(0, 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // A soft glow under the ship so it never melts into the dark.
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 34);
    glow.addColorStop(0, 'rgba(95, 232, 255, 0.25)');
    glow.addColorStop(1, 'rgba(95, 232, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 34, y - 34, 68, 68);
  }

  function drawParticles(state) {
    for (const spark of state.particles) {
      if (!spark.active) continue;
      ctx.globalAlpha = Math.max(0, spark.life / spark.maxLife);
      ctx.fillStyle = spark.gold ? PALETTE.mote : PALETTE.shard;
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, screen, best) {
    const score = String(state.score).padStart(6, '0');
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('S C O R E', FIELD.width / 2, 34);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 40px ${FONT}`;
    ctx.fillText(score, FIELD.width / 2, 74);
    if (state.combo > 1) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `800 22px ${FONT}`;
      ctx.fillText(`COMBO x${state.combo}`, FIELD.width / 2, 104);
    }
    // Lives, top left, as hearts.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('L I V E S', 28, 34);
    ctx.fillStyle = state.lives === 1 ? PALETTE.danger : PALETTE.shard;
    ctx.font = '28px sans-serif';
    ctx.fillText(hearts(state.lives), 28, 66);
    // Wave, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('W A V E', FIELD.width - 28, 34);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 40px ${FONT}`;
    ctx.fillText(String(state.wave), FIELD.width - 28, 74);
    // Dash: a small bar under the score, full when the dash is ready.
    const ready = state.ship.dashCooldown === 0;
    const frac = ready ? 1 : 1 - state.ship.dashCooldown / 2.0;
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(FIELD.width / 2 - 60, 116, 120, 6);
    ctx.fillStyle = ready ? PALETTE.ship : 'rgba(95, 232, 255, 0.45)';
    ctx.fillRect(FIELD.width / 2 - 60, 116, 120 * frac, 6);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(ready ? 'DASH READY — SPACE' : 'DASH…', FIELD.width / 2, 138);
    if (screen === SCREEN_PLAY) {
      ctx.fillStyle = 'rgba(147, 161, 201, 0.75)';
      ctx.font = `600 14px ${FONT}`;
      ctx.fillText('← → or mouse to steer · SPACE to dash · P to pause', FIELD.width / 2, FIELD.height - 18);
    }
    if (state.waveFlash > 0) {
      ctx.globalAlpha = Math.min(1, state.waveFlash);
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `800 44px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`WAVE ${state.wave}`, FIELD.width / 2, 220);
      ctx.globalAlpha = 1;
    }
    if (state.hitFlash > 0) {
      ctx.globalAlpha = state.hitFlash * 0.35;
      ctx.fillStyle = PALETTE.danger;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.globalAlpha = 1;
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `800 34px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('SHARD HIT!', FIELD.width / 2, 300);
    }
  }

  function dim() {
    ctx.fillStyle = 'rgba(4, 6, 16, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(18, 26, 56, 0.92)';
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.fill();
    ctx.stroke();
  }

  function drawTitle(state, best, time) {
    dim();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 84px ${FONT}`;
    ctx.fillText('LUMEN ORBIT', FIELD.width / 2, 218);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 26px ${FONT}`;
    ctx.fillText('Harvest the light. Dodge the dark.', FIELD.width / 2, 262);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `500 19px ${FONT}`;
    ctx.fillText('Ride the ring around the star. Catch golden sun-motes as they cross it.', FIELD.width / 2, 330);
    ctx.fillText('Red void shards cost a life — three lives, then the run ends.', FIELD.width / 2, 360);
    ctx.fillText('Catching motes in a row builds your combo up to x5. Comets are worth 50.', FIELD.width / 2, 390);
    ctx.fillStyle = PALETTE.ship;
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText('← →  or mouse to steer    ·    SPACE to dash    ·    P to pause', FIELD.width / 2, 448);
    if (best > 0) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `700 22px ${FONT}`;
      ctx.fillText(`BEST  ${String(best).padStart(6, '0')}`, FIELD.width / 2, 500);
    }
    // Blink on a phase of the clock, not on a floored product: a floating-point
    // edge must never hide the prompt in a staged screenshot.
    if ((time % 1.6) < 1.0) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `800 26px ${FONT}`;
      ctx.fillText('PRESS SPACE OR CLICK TO START', FIELD.width / 2, 566);
    }
  }

  function drawPaused() {
    dim();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 56px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, 340);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText('Press P or Space to keep playing', FIELD.width / 2, 388);
  }

  function drawOver(state, best) {
    dim();
    panel(FIELD.width / 2 - 330, 150, 660, 420);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `800 64px ${FONT}`;
    ctx.fillText('GAME OVER', FIELD.width / 2, 236);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 17px ${FONT}`;
    ctx.fillText('A void shard caught the harvester.', FIELD.width / 2, 272);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('F I N A L   S C O R E', FIELD.width / 2, 330);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 58px ${FONT}`;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 394);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText(`BEST  ${String(best).padStart(6, '0')}`, FIELD.width / 2, 438);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}  ·  MAX COMBO x${state.maxCombo}`, FIELD.width / 2, 476);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText('PRESS SPACE TO PLAY AGAIN', FIELD.width / 2, 532);
  }

  function draw(state, screen, best, time) {
    fit();
    const shakeX = state.shake > 0 ? Math.sin(time * 61) * 7 * state.shake : 0;
    const shakeY = state.shake > 0 ? Math.cos(time * 53) * 7 * state.shake : 0;
    ctx.save();
    ctx.translate(shakeX, shakeY);
    drawBackground(state, time);
    drawStar(state, time);
    drawRings(state);
    for (const item of state.drifters) if (item.active) drawDrifter(item, time);
    drawShip(state, time);
    drawParticles(state);
    ctx.restore();
    drawHud(state, screen, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best, time);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
