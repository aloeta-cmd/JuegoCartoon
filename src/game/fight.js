// Escena de combate contra un jefe.
import { cardText, inkBlob, inkPoly, starburst, INK } from '../engine/ink.js';
import { W, H, GROUND, COL, clamp, lerp } from './consts.js';
import { Player, WEAPONS, METER_MAX } from './player.js';
import { Fx } from './fx.js';
import { getShow, hasShow } from './registry.js';
import { drawPanel, drawMenuList, tapList } from './ui.js';
import { settings } from './settings.js';
import { fmtClock } from './rush.js';
import { decoTitle } from './deco.js';
import { tr } from '../i18n/index.js';

export class Fight {
  constructor(app, id = 'nubarrona') {
    this.app = app;
    this.audio = app.audio;
    this.film = app.film;
    this.id = hasShow(id) ? id : 'nubarrona';
    this.entry = getShow(this.id);
    this.def = this.entry.def;
    const key = 'stage_' + this.id;
    this.stage = app.cache[key] || (app.cache[key] = new this.entry.Stage());
    this.reset();
  }

  // jefe con squash & stretch y estela («smear») al soltar un ataque
  drawBoss(ctx) {
    const b = this.boss;
    const sq = b.squash?.() || [1, 1];
    const [ax, ay] = b.anchor?.() || [b.x, b.y];
    const withScale = (fn) => {
      if (sq[0] === 1 && sq[1] === 1) return fn();
      ctx.save();
      ctx.translate(ax, ay);
      ctx.scale(sq[0], sq[1]);
      ctx.translate(-ax, -ay);
      fn();
      ctx.restore();
    };
    if (b.release > 0.35 && !b.ko && !settings.get('calm')) {
      // copias fantasma desplazadas hacia atrás: el «smear» de los dibujos animados
      const dx = -Math.cos(b.smearDir);
      const dy = -Math.sin(b.smearDir);
      for (const [d, a] of [
        [26, 0.12],
        [13, 0.22],
      ]) {
        ctx.save();
        ctx.globalAlpha = a * b.release;
        ctx.translate(dx * d * b.release, dy * d * b.release);
        withScale(() => b.draw(ctx));
        ctx.restore();
      }
      // líneas de velocidad
      ctx.save();
      ctx.strokeStyle = 'rgba(27,19,12,0.55)';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        const ox = ax - dy * i * 22 + dx * 70;
        const oy = ay + dx * i * 22 + dy * 70 - 40;
        const len = (40 + (i % 2 ? 0 : 20)) * b.release;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + dx * len, oy + dy * len);
        ctx.stroke();
      }
      ctx.restore();
    }
    withScale(() => b.draw(ctx));
  }

  // «impact frame»: 2 fotogramas de alto contraste en los golpes grandes (no en efectos suaves)
  impact(x, y) {
    if (settings.get('calm')) return;
    this.impactT = 2 / 24;
    this.impactAt = [x - this.camX, y];
    this.hitstop = Math.max(this.hitstop, 0.1);
  }

  drawImpact(ctx) {
    if (!(this.impactT > 0)) return;
    const first = this.impactT > 1 / 24;
    const [x, y] = this.impactAt;
    ctx.save();
    ctx.fillStyle = first ? '#0a0604' : '#fff6dc';
    ctx.fillRect(0, 0, W, H);
    starburst(ctx, x, y, 260, 14, first ? '#fff6dc' : '#0a0604', 4990, this.t * 3);
    ctx.restore();
  }

  // reintentar: en la Función Doble se vuelve a empezar desde el primer acto
  retry() {
    if (this.rush) this.app.startRush();
    else this.reset();
  }

  // cronómetro de la Función Doble
  drawRushClock(ctx) {
    if (!this.rush) return;
    const t = this.rush.time + this.fightTime;
    ctx.save();
    ctx.fillStyle = 'rgba(27,19,12,0.6)';
    ctx.fillRect(W - 176, 10, 164, 52);
    ctx.strokeStyle = '#e3b23c';
    ctx.lineWidth = 2;
    ctx.strokeRect(W - 176, 10, 164, 52);
    ctx.restore();
    cardText(ctx, `⏱ ${fmtClock(t)}`, W - 94, 30, 20, '#fff6c8', INK, 'center', 4980);
    cardText(ctx, tr('Acto {n} de {total}', { n: this.rush.idx + 1, total: this.rush.total }), W - 94, 51, 12, '#e3b23c', INK, 'center', 4981);
  }

  // el iris se abre y se cierra sobre Chispa
  irisFocus() {
    const [x, y] = this.player.center();
    return [x - this.camX, y];
  }

  reset() {
    this.fx = new Fx();
    this.shots = [];
    this.bullets = [];
    this.coop = !!this.app.coop;
    this.app.input.coop = this.coop;
    this.players = [new Player(this, 0)];
    if (this.coop) this.players.push(new Player(this, 1));
    this.rush = this.app.rush;
    // en la Función Doble las bombillas pasan de un acto al siguiente
    if (this.rush?.hp) for (const p of this.players) p.hp = Math.min(p.maxHp, this.rush.hp[p.slot] ?? p.maxHp);
    this.player = this.players[0]; // «foco» de los jefes: va cambiando entre jugadores vivos
    this.focusT = 0;
    this.camX = 0;
    this.level = null;
    this.boss = new this.entry.Boss(this);
    if (this.boss.isLevel) this.level = this.boss;
    this.boss.start();
    this.t = 0;
    this.state = 'intro';
    this.started = false;
    this.paused = false;
    this.menuSel = 0;
    this.hitstop = 0;
    this.dark = 0;
    this.darkTarget = 0;
    this.endT = 0;
    this.fightTime = 0;
    for (const p of this.players) p.locked = true;
    this.audio.setIntensity(0);
    this.audio.stop();
    this.audio.play(this.def.song || 'boss1');
    this.audio.sfx('fanfare');
    document.body.classList.add('playing');
  }

  setDark(v) {
    this.darkTarget = v;
  }

  clearBullets() {
    for (const b of this.bullets) this.fx.puff(b.x, b.y, 8, 'rgba(200,220,240,0.9)');
    this.bullets.length = 0;
  }

  superFlash(p) {
    const [cx, cy] = p.center();
    this.film.flash = 1;
    this.film.shake = 14;
    this.audio.sfx('super');
    this.fx.word(cx, cy - 70, tr('¡FOGONAZO!'), '#fff6c8', 44);
    for (let i = 0; i < 3; i++) this.fx.ring(cx, cy, '#fff6c8');
    this.clearBullets();
    this.boss.hazards = this.boss.hazards.filter((h) => h.warn > 0);
    if (this.boss.superDamage) this.boss.superDamage(90);
    else this.boss.damage(90);
    for (const t of this.boss.targets()) this.fx.burst(t[0], t[1], '#fff6c8', 2);
  }

  bounds() {
    if (!this.level) return [20, W - 20];
    return [this.camX + 20, this.level.worldW - 20];
  }

  // Relevo de luz: en cooperativo, quien cae se queda como lucecita hasta que el otro lo reenciende
  updateCoop(dt) {
    const live = this.players.filter((p) => !p.dead);
    this.focusT -= dt;
    if (live.length && (this.focusT <= 0 || this.player.dead)) {
      this.focusT = 3 + Math.random() * 2;
      this.player = live[Math.floor(Math.random() * live.length)];
    }
    for (const p of this.players) {
      if (!p.dead) continue;
      const mate = this.players.find((q) => q !== p && !q.dead);
      if (!mate) continue;
      const [wx, wy] = this.wispPos(p);
      const near = Math.hypot(mate.x - wx, mate.y - 30 - wy) < 70;
      p.revive = near ? p.revive + dt : Math.max(0, p.revive - dt * 0.5);
      if (p.revive >= 0.9) this.revivePlayer(p);
    }
  }

  wispPos(p) {
    if (this.level) {
      // en los tejados la lucecita sigue de cerca al compañero
      const mate = this.players.find((q) => q !== p && !q.dead);
      if (mate) {
        p.wx = p.wx == null ? mate.x : p.wx + (mate.x - 80 * mate.face - p.wx) * 0.02;
        p.wy = Math.min(mate.y - 90, 380);
        return [p.wx, p.wy + Math.sin(this.t * 3) * 6];
      }
    }
    return [p.x, Math.min(p.y, GROUND) - 60 + Math.sin(this.t * 3) * 6];
  }

  revivePlayer(p, silent = false) {
    const mate = this.players.find((q) => q !== p && !q.dead);
    p.dead = false;
    p.hp = 1;
    p.revive = 0;
    p.iframes = 2;
    p.hurtBlink = 2;
    p.wx = null;
    if (mate) {
      p.x = mate.x - 30 * mate.face;
      p.y = mate.y;
      p.vy = 0;
      p.onGround = mate.onGround;
    }
    if (!silent) {
      this.audio.sfx('flash');
      this.fx.ring(p.x, p.y - 30, '#fff6c8');
      this.fx.word(p.x, p.y - 90, tr('¡REENCENDIDO!'), '#fff6c8', 26);
    }
  }

  drawWisps(ctx) {
    for (const p of this.players) {
      if (!p.dead || !this.coop || this.state !== 'play') continue;
      const [x, y] = this.wispPos(p);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255,220,120,${0.35 + 0.15 * Math.sin(this.t * 8)})`;
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      inkBlob(ctx, x, y, 8, 10, p.slot === 1 ? '#ffcc4d' : '#fff0a8', 2, 4800 + p.slot);
      ctx.strokeStyle = '#fff6c8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, 28, -Math.PI / 2, -Math.PI / 2 + (p.revive / 0.9) * Math.PI * 2);
      ctx.stroke();
      cardText(ctx, tr('¡Reenciende a {name}!', { name: p.name }), x, y - 40, 14, '#fff6c8', INK, 'center', 4810 + p.slot);
    }
  }

  onPlayerDead(who) {
    if (this.coop && this.players.some((p) => !p.dead)) {
      this.audio.sfx('lose');
      this.fx.word(who.x, who.y - 90, tr('¡SE APAGÓ!'), '#fff6c8', 28);
      return;
    }
    this.state = 'dead';
    this.endT = 0;
    this.audio.stop();
    this.audio.sfx('lose');
  }

  onBossKO() {
    this.state = 'ko';
    this.endT = 0;
    const [ix, iy] = this.boss.anchor?.() || [this.boss.x, this.boss.y];
    this.impact(ix, iy - 60);
    for (const p of this.players) {
      if (p.dead) this.revivePlayer(p, true);
      p.locked = true;
      p.iframes = 99;
      p.victory = true;
    }
    this.audio.stop();
    this.audio.sfx('victory');
  }

  // ---------------- Actualización ----------------
  update(dt) {
    const inp = this.app.input;
    if (this.state === 'defeat') return this.updateDefeat(inp);

    if (inp.pressed('pause') && (this.state === 'play' || this.state === 'intro')) {
      this.paused = !this.paused;
      this.menuSel = 0;
      this.audio.sfx('tick');
      return;
    }
    if (this.paused) return this.updatePause(inp);

    if (this.impactT > 0) this.impactT -= dt;
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      return;
    }

    this.t += dt;
    this.dark = lerp(this.dark, this.darkTarget, Math.min(1, dt * 1.5));
    this.stage.update(dt, this.boss.phase >= 2 && !this.boss.done);

    if (this.state === 'intro' && this.t > 2.4) {
      this.state = 'play';
      this.started = true;
      for (const p of this.players) p.locked = false;
    }
    if (this.state === 'play') this.fightTime += dt;

    for (const p of this.players) p.update(dt, inp.forPlayer(p.slot));
    if (this.coop) this.updateCoop(dt);
    if (this.level) {
      const live = this.players.filter((p) => !p.dead);
      const ax = (live.length ? live : this.players).reduce((a, p) => a + p.x, 0) / (live.length || this.players.length);
      const target = clamp(ax - 360, 0, this.level.worldW - W);
      // la cámara sólo avanza: el camino a la función es de ida
      this.camX = Math.max(this.camX, this.camX + (target - this.camX) * Math.min(1, dt * 5));
      this.fx.camX = this.camX;
    }
    this.boss.update(dt);
    this.updateShots(dt);
    this.updateBullets(dt);
    this.fx.update(dt);

    if (this.state === 'dead') {
      this.endT += dt;
      if (this.endT > 2.2) {
        this.state = 'defeat';
        this.menuSel = 0;
      }
    }
    if (this.state === 'ko') {
      this.endT += dt;
      if (this.endT > 4.2 && !this.leaving) {
        const sum = (k) => this.players.reduce((a, p) => a + p.stats[k], 0);
        this.leaving = true;
        if (this.rush)
          return this.app.rushActDone({
            time: this.fightTime,
            hits: sum('hits'),
            flashes: sum('flashes'),
            hp: this.players.map((p) => p.hp),
            maxHp: this.players.map((p) => p.maxHp),
          });
        this.app.showResults({
          boss: this.def,
          time: this.fightTime,
          hits: sum('hits'),
          flashes: sum('flashes'),
          supers: sum('supers'),
          coop: this.coop,
          easy: settings.get('easy'),
          hp: this.player.hp,
          ...(this.level ? this.level.stats() : {}),
        });
      }
    }
  }

  updatePause(inp) {
    const opts = [tr('Continuar'), tr('Reintentar'), this.audio.musicOn ? tr('Música: sí') : tr('Música: no'), tr('Salir al mapa')];
    if (inp.pressed('up')) this.menuSel = (this.menuSel + opts.length - 1) % opts.length;
    if (inp.pressed('down')) this.menuSel = (this.menuSel + 1) % opts.length;
    if (inp.pressed('up') || inp.pressed('down')) this.audio.sfx('tick');
    if (inp.pressed('back')) this.paused = false;
    const tapped = tapList(inp.tap, opts.length, W / 2, H / 2 - 40, 46);
    if (tapped >= 0) this.menuSel = tapped;
    if (inp.ok() || tapped >= 0) {
      this.audio.sfx('select');
      if (this.menuSel === 0) this.paused = false;
      else if (this.menuSel === 1) this.retry();
      else if (this.menuSel === 2) this.audio.musicOn = !this.audio.musicOn;
      else this.app.goMap();
    }
  }

  updateDefeat(inp) {
    this.t += 1 / 60;
    this.fx.update(1 / 60);
    if (inp.pressed('up') || inp.pressed('down')) {
      this.menuSel = 1 - this.menuSel;
      this.audio.sfx('tick');
    }
    const tapped = tapList(inp.tap, 2, W / 2, H / 2 + 45, 48);
    if (tapped >= 0) this.menuSel = tapped;
    if (inp.ok() || tapped >= 0) {
      this.audio.sfx('select');
      if (this.menuSel === 0) this.retry();
      else this.app.goMap();
    }
  }

  updateShots(dt) {
    const boss = this.boss;
    const S = this.shots;
    for (let i = S.length - 1; i >= 0; i--) {
      const s = S[i];
      s.life -= dt;
      if (s.homing || s.seek) {
        const tp = boss.aimPoint?.(s.x, s.y);
        if (tp && !boss.ko) {
          const want = Math.atan2(tp[1] - s.y, tp[0] - s.x);
          const cur = Math.atan2(s.vy, s.vx);
          let d = want - cur;
          while (d > Math.PI) d -= Math.PI * 2;
          while (d < -Math.PI) d += Math.PI * 2;
          const turn = (s.homing ? 5 : 2.5) * dt;
          const na = cur + clamp(d, -turn, turn);
          let sp = Math.hypot(s.vx, s.vy);
          if (s.homing) sp = Math.min(760, sp + 900 * dt);
          s.vx = Math.cos(na) * sp;
          s.vy = Math.sin(na) * sp;
        }
        if (s.homing && Math.random() < 0.5) this.fx.puff(s.x, s.y, 4, 'rgba(220,255,240,0.7)', -s.vx * 0.1, -s.vy * 0.1);
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const cx = this.camX;
      let dead = s.life <= 0 || s.x < cx - 40 || s.x > cx + W + 40 || s.y < -60 || s.y > (this.level ? H + 20 : GROUND + 10) || !!this.level?.solidAt(s.x, s.y);
      if (!dead) {
        for (const b of this.bullets) {
          if (!(b.hp > 0)) continue;
          if (Math.hypot(b.x - s.x, b.y - s.y) < b.r + s.r) {
            b.hp -= s.dmg;
            this.fx.burst(s.x, s.y, '#ffe9a8');
            this.audio.sfx('hit');
            if (b.hp <= 0) {
              b.dead = true;
              b.onDeath?.(this, b);
            }
            dead = true;
            break;
          }
        }
      }
      if (!dead && boss.hit(s.x, s.y, s.r)) {
        boss.damage(s.dmg * (settings.get('easy') ? 1.3 : 1));
        this.fx.burst(s.x, s.y, s.kind === 'beam' ? '#fff6c8' : '#ffe9a8');
        if (s.kind === 'beam') {
          this.fx.word(s.x, s.y - 30, tr('¡PUM!'), '#fff6c8', 28);
          this.film.shake = 5;
        }
        dead = true;
      }
      if (dead) {
        S[i] = S[S.length - 1];
        S.pop();
      }
    }
  }

  updateBullets(dt) {
    const B = this.bullets;
    for (let i = B.length - 1; i >= 0; i--) {
      const b = B[i];
      let remove = !!b.dead;
      if (b.update) {
        if (!remove && b.update(b, dt, this)) remove = true;
      } else {
        b.vy += (b.grav || 0) * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.t = (b.t || 0) + dt;
      }

      if (!b.update && b.y + b.r >= GROUND) {
        if (b.kind === 'hail' && b.bounces > 0) {
          b.y = GROUND - b.r;
          b.vy = -Math.abs(b.vy) * b.bounce;
          b.bounces--;
          this.fx.puff(b.x, GROUND - 4, 8, 'rgba(240,240,250,0.9)');
        } else if (b.onGround === 'split') {
          this.fx.splash(b.x, GROUND - 4);
          for (const dir of [-1, 1]) this.bullets.push({ kind: 'runner', x: b.x + dir * 10, y: GROUND - 10, vx: dir * 270, vy: -120, r: 10, grav: 900, bounce: 0.4, bounces: 99 });
          remove = true;
        } else if (b.kind === 'runner') {
          b.y = GROUND - b.r;
          b.vy = -160;
        } else {
          this.fx.splash(b.x, GROUND - 2);
          remove = true;
        }
      }
      if (!b.update && (b.x < -60 || b.x > W + 60 || b.y < -200)) remove = true;

      for (const p of this.players) {
        if (remove || p.dead || b.noHit) continue;
        const box = p.box;
        const [pcx, pcy] = p.center();
        {
          let touching;
          if (p.flashT > 0) {
            touching = Math.hypot(b.x - pcx, b.y - pcy) < 44 + b.r;
          } else {
            const r = b.r * 0.75;
            const nx = clamp(b.x, box.x, box.x + box.w);
            const ny = clamp(b.y, box.y, box.y + box.h);
            touching = (b.x - nx) ** 2 + (b.y - ny) ** 2 < r * r;
          }
          if (touching && (p.flashT > 0 || p.iframes <= 0)) {
            const absorbed = p.touch(b);
            if (!b.persist) remove = true;
            else if (absorbed) b.onAbsorb?.(this, b);
          }
        }
      }
      if (remove) {
        B[i] = B[B.length - 1];
        B.pop();
      }
    }
  }

  // ---------------- Dibujo ----------------
  draw(ctx) {
    this.stage.camX = this.camX;
    this.stage.drawBack(ctx, this.t, this.dark);
    ctx.save();
    ctx.translate(-Math.round(this.camX), 0);
    this.boss.drawHazards(ctx);
    this.drawBoss(ctx);
    this.drawShadow(ctx);
    for (let i = this.players.length - 1; i >= 0; i--) if (!(this.coop && this.players[i].dead && this.state === 'play')) this.players[i].draw(ctx);
    this.drawWisps(ctx);
    this.drawShots(ctx);
    this.drawBullets(ctx);
    this.boss.drawFront?.(ctx);
    this.fx.draw(ctx);
    ctx.restore();
    this.stage.drawRain?.(ctx, this.boss.phase >= 2 && !this.boss.done ? 1 : 0);
    this.drawImpact(ctx);
    this.drawHud(ctx);
    this.drawCards(ctx);
    if (this.paused) this.drawPause(ctx);
    if (this.state === 'defeat') this.drawDefeat(ctx);
  }

  drawShadow(ctx) {
    for (const p of this.players) this.drawShadowOf(ctx, p);
  }

  drawShadowOf(ctx, p) {
    const gy = this.level ? this.level.shadowY(p.x, p.y) : GROUND;
    if (gy == null) return;
    const h = clamp((gy - p.y) / 300, 0, 1);
    ctx.fillStyle = `rgba(40,15,5,${0.35 * (1 - h)})`;
    ctx.beginPath();
    ctx.ellipse(p.x, gy + 2, 22 * (1 - h * 0.5), 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawShots(ctx) {
    ctx.save();
    for (const s of this.shots) {
      const a = Math.atan2(s.vy, s.vx);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(a);
      if (s.kind === 'spark') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255,220,120,0.35)';
        ctx.beginPath();
        ctx.ellipse(-8, 0, 20, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        inkBlob(ctx, 0, 0, 10, 5.5, COL.glow, 2, (s.x | 0) % 7);
        inkBlob(ctx, 2, -1, 4, 2, '#ffffff', 0.1, 3);
      } else if (s.kind === 'flare') {
        starburst(ctx, 0, 0, 10, 5, '#ff9b52', 77 + ((s.life * 20) | 0), s.life * 12);
      } else if (s.kind === 'rocket') {
        inkBlob(ctx, 0, 0, 12, 6, '#9fe3c6', 2, 5);
        inkBlob(ctx, -10, 0, 4, 4, '#ffe27a', 1.5, 6);
        inkBlob(ctx, 6, -2, 3, 2, '#ffffff', 0.1, 8);
      } else if (s.kind === 'beam') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255,240,170,0.5)';
        ctx.beginPath();
        ctx.ellipse(-30, 0, 50, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        inkBlob(ctx, -14, 0, 26, 8, '#fff6c8', 2.5, 11);
        inkBlob(ctx, -10, 0, 14, 3, '#ffffff', 0.1, 12);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  drawBullets(ctx) {
    const hi = settings.get('contrast');
    for (const b of this.bullets) {
      if (hi && !b.noHit) {
        // contorno de alto contraste
        ctx.strokeStyle = b.hp > 0 ? '#ff3b6b' : '#ff2a1a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 6 + Math.sin(this.t * 12) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#fffbe8';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      if (b.draw) {
        b.draw(ctx, b, this.t);
        continue;
      }
      const id = 3000 + ((b.x | 0) % 13);
      if (b.kind === 'drop' || b.kind === 'bigdrop' || b.kind === 'runner') {
        const a = Math.atan2(b.vy, b.vx) - Math.PI / 2;
        const r = b.r;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.kind === 'runner' ? 0 : a);
        // gota con punta
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.moveTo(0, -r * 2.1);
        ctx.quadraticCurveTo(r * 1.35, 0, 0, r * 1.15);
        ctx.quadraticCurveTo(-r * 1.35, 0, 0, -r * 2.1);
        ctx.fill();
        ctx.fillStyle = b.kind === 'bigdrop' ? '#4f93c4' : COL.drop;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.7);
        ctx.quadraticCurveTo(r * 1.05, 0, 0, r * 0.85);
        ctx.quadraticCurveTo(-r * 1.05, 0, 0, -r * 1.7);
        ctx.fill();
        ctx.fillStyle = '#e8f6ff';
        ctx.beginPath();
        ctx.ellipse(-r * 0.3, -r * 0.2, r * 0.18, r * 0.32, 0.3, 0, Math.PI * 2);
        ctx.fill();
        if (b.kind !== 'drop') {
          // carita
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.ellipse(-r * 0.25, r * 0.1, 1.8, 3, 0, 0, Math.PI * 2);
          ctx.ellipse(r * 0.25, r * 0.1, 1.8, 3, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (b.kind === 'hail') {
        inkBlob(ctx, b.x, b.y, b.r, b.r, '#eef3f8', 2.5, id);
        inkBlob(ctx, b.x - 3, b.y - 4, 4, 3, '#ffffff', 0.1, id + 1);
        ctx.strokeStyle = 'rgba(90,120,150,0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(b.x - 5, b.y + 2);
        ctx.lineTo(b.x + 4, b.y + 5);
        ctx.stroke();
      }
    }
  }

  drawPlayerHud(ctx, p, ox) {
    ctx.save();
    ctx.translate(ox, 0);
    // en táctil el marcador sube arriba para no quedar bajo la palanca
    const by = this.app.input.usingTouch ? 40 : H - 34;
    // bombillas de vida
    for (let i = 0; i < p.maxHp; i++) {
      const x = 34 + i * 34;
      const y = by;
      const on = i < p.hp;
      if (on) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255,220,120,0.25)';
        ctx.beginPath();
        ctx.arc(x, y - 4, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      inkBlob(ctx, x, y - 5, 11, 12, on ? '#fff0a8' : '#7d7466', 2.5, 4000 + i);
      inkPoly(
        ctx,
        [
          [x - 6, y + 5],
          [x + 6, y + 5],
          [x + 5, y + 14],
          [x - 5, y + 14],
        ],
        '#b9a27a',
        2,
        4010 + i
      );
      if (!on) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 5, y - 12);
        ctx.lineTo(x + 2, y - 5);
        ctx.lineTo(x - 3, y);
        ctx.stroke();
      }
    }
    // medidor de luz (Destellos)
    for (let i = 0; i < METER_MAX; i++) {
      const x = 150 + i * 24;
      const y = by - 2;
      const on = i < p.meter;
      const full = p.meter >= METER_MAX;
      const pulse = full ? 0.5 + 0.5 * Math.sin(this.t * 10) : 1;
      inkPoly(
        ctx,
        [
          [x - 8, y - 12],
          [x + 8, y - 12],
          [x + 8, y + 12],
          [x - 8, y + 12],
        ],
        on ? `rgba(255,${Math.floor(200 + 50 * pulse)},110,1)` : '#4a3f33',
        2.2,
        4100 + i
      );
    }
    if (p.meter >= METER_MAX)
      cardText(ctx, this.app.input.usingTouch ? tr('★ ¡Fogonazo listo!') : tr('¡Fogonazo listo! (E)'), 214, this.app.input.usingTouch ? by + 30 : by - 30, 15, '#fff0a8', INK, 'center', 4200);
    // arma y rayos cargados
    const w = WEAPONS[p.weapon];
    cardText(ctx, tr(w.name), 290, by - 2, 18, w.color, INK, 'left', 4300);
    for (let i = 0; i < p.charged; i++) starburst(ctx, 390 + i * 20, by - 2, 8, 5, '#fff6c8', 4400 + i, this.t * 4);

    if (this.coop) cardText(ctx, p.name, 34, (this.app.input.usingTouch ? 40 : H - 34) - 24, 13, p.slot === 1 ? '#ffcc4d' : '#f2b84b', INK, 'left', 4290 + p.slot);
    ctx.restore();
  }

  drawHud(ctx) {
    this.drawRushClock(ctx);
    this.drawPlayerHud(ctx, this.players[0], 0);
    if (this.coop) this.drawPlayerHud(ctx, this.players[1], W - 440);
    // tormentómetro (vida del jefe)
    if (this.state !== 'intro' || this.t > 1.2) {
      const bw = 260;
      const x0 = W / 2 - bw / 2;
      const y0 = 18;
      const k = this.boss.hp / this.boss.maxHp;
      inkPoly(
        ctx,
        [
          [x0, y0],
          [x0 + bw, y0],
          [x0 + bw, y0 + 12],
          [x0, y0 + 12],
        ],
        '#3a2f28',
        2.5,
        4500
      );
      if (k > 0) {
        ctx.fillStyle = this.boss.phase === 1 ? '#9fb6cc' : this.boss.phase === 2 ? '#7f8fb5' : '#c8a0d8';
        ctx.fillRect(x0 + 2, y0 + 2, (bw - 4) * k, 8);
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      for (const f of [2 / 3, 1 / 3]) {
        ctx.beginPath();
        ctx.moveTo(x0 + bw * f, y0 - 3);
        ctx.lineTo(x0 + bw * f, y0 + 15);
        ctx.stroke();
      }
      cardText(ctx, this.def.name, W / 2, y0 + 28, 14, '#f3e6c4', INK, 'center', 4510);
    }
  }

  drawCards(ctx) {
    const t = this.t;
    if (this.state === 'intro' || (this.state === 'play' && t < 3.2)) {
      if (t < 1.7) {
        const k = Math.min(1, t / 0.25);
        drawPanel(ctx, W / 2, 170, 520 * k, 130, 4600);
        if (k >= 1) {
          cardText(ctx, this.def.name.toUpperCase(), W / 2, 150, 44, '#f3e6c4', INK, 'center', 4610);
          cardText(ctx, this.def.subtitle, W / 2, 200, 20, '#e3b23c', INK, 'center', 4620);
        }
      } else if (t < 3.2) {
        const k = (t - 1.7) / 1.5;
        const s = k < 0.15 ? k / 0.15 : 1;
        ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
        starburst(ctx, W / 2, 250, 190 * s, 16, '#e3b23c', 4630, t * 0.5);
        cardText(ctx, tr('¡A ESCENA!'), W / 2, 250, 64 * s, '#fff6c8', INK, 'center', 4640);
        ctx.globalAlpha = 1;
      }
    }
    if (this.state === 'ko') {
      const k = this.endT;
      if (k > 0.2) {
        const s = Math.min(1, (k - 0.2) / 0.2);
        starburst(ctx, W / 2, 230, 240 * s, 18, '#fff0a8', 4650, k * 0.3);
        cardText(ctx, this.def.winCard || tr('¡SE DESPEJÓ!'), W / 2, 230, 70 * s, '#c8442e', INK, 'center', 4660);
      }
    }
    if (this.state === 'dead' && this.endT > 0.6) {
      cardText(ctx, tr('¡SE FUNDIÓ LA BOMBILLA!'), W / 2, 220, 52, '#f3e6c4', INK, 'center', 4670);
    }
  }

  drawPause(ctx) {
    ctx.fillStyle = 'rgba(15,8,2,0.55)';
    ctx.fillRect(0, 0, W, H);
    drawPanel(ctx, W / 2, H / 2, 380, 300, 4700);
    decoTitle(ctx, tr('INTERMEDIO'), W / 2, H / 2 - 112, 32, { id: 4710, t: this.t });
    const opts = [tr('Continuar'), tr('Reintentar'), this.audio.musicOn ? tr('Música: sí') : tr('Música: no'), tr('Salir al mapa')];
    drawMenuList(ctx, opts, this.menuSel, W / 2, H / 2 - 40, 46, this.t);
  }

  drawDefeat(ctx) {
    ctx.fillStyle = 'rgba(15,8,2,0.6)';
    ctx.fillRect(0, 0, W, H);
    drawPanel(ctx, W / 2, H / 2, 600, 330, 4800);
    decoTitle(ctx, tr('¡SE FUNDIÓ LA BOMBILLA!'), W / 2, H / 2 - 122, 30, { id: 4810, t: this.t, color: '#f08a5d' });
    ctx.font = 'italic 19px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3a2a1a';
    ctx.fillText(`«${this.def.quoteLose}»`, W / 2, H / 2 - 65);
    const pct = Math.round(this.boss.progress * 100);
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(`${this.def.progressLabel}: ${pct}%`, W / 2, H / 2 - 30);
    drawMenuList(ctx, [this.rush ? tr('Empezar de nuevo') : tr('Reintentar'), tr('Volver al mapa')], this.menuSel, W / 2, H / 2 + 45, 48, this.t);
  }
}
