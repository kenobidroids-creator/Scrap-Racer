'use strict';

const Renderer = {
    canvas:  null,
    ctx:     null,
    camX:    0,
    camY:    0,
    trackCanvas: null,  // pre-baked track

    init(canvas) {
        this.canvas = canvas;
        this.ctx    = canvas.getContext('2d');
        this.ctx.imageSmoothingEnabled = false;
    },

    // ── Camera ─────────────────────────────────────────────────────────────
    updateCamera(player, smooth = 0.1) {
        const tx = player.x - this.canvas.width  * 0.5;
        const ty = player.y - this.canvas.height * 0.5;
        this.camX += (tx - this.camX) * smooth;
        this.camY += (ty - this.camY) * smooth;
    },

    worldToScreen(wx, wy) {
        return { x: wx - this.camX, y: wy - this.camY };
    },

    // ── Pre-bake track onto offscreen canvas ──────────────────────────────
    bakeTrack(trackDef) {
        const tc = document.createElement('canvas');
        tc.width  = trackDef.worldW;
        tc.height = trackDef.worldH;
        const c   = tc.getContext('2d');
        const th  = trackDef.theme;

        // Ground fill
        c.fillStyle = th.ground;
        c.fillRect(0, 0, trackDef.worldW, trackDef.worldH);

        // Road surface (flood-fill approach: tint the driveable area slightly)
        c.fillStyle = th.road;
        c.fillRect(0, 0, trackDef.worldW, trackDef.worldH);

        // Dirt edges / pixel noise
        c.fillStyle = th.ground;
        for (let i = 0; i < 1800; i++) {
            const px = Math.random() * trackDef.worldW;
            const py = Math.random() * trackDef.worldH;
            c.fillRect(Math.floor(px), Math.floor(py), 2, 2);
        }

        // Boost pads
        for (const b of trackDef.boostPads) {
            c.fillStyle = '#00ffcc44';
            c.strokeStyle = '#00ffcc';
            c.lineWidth = 2;
            c.fillRect(b.x, b.y, b.w, b.h);
            c.strokeRect(b.x, b.y, b.w, b.h);
            // Arrows
            c.fillStyle = '#00ffcc';
            for (let ax = b.x+10; ax < b.x+b.w-10; ax += 20) {
                c.fillRect(ax, b.y+b.h/2-1, 10, 2);
                c.fillRect(ax+6, b.y+b.h/2-4, 4, 4);
                c.fillRect(ax+6, b.y+b.h/2, 4, 4);
            }
        }

        // Road lines (centre dashes on straights approximated)
        c.setLineDash([30, 25]);
        c.strokeStyle = th.lineCol;
        c.lineWidth = 3;
        // horizontal centerlines
        const innerTop    = trackDef.walls.find(w => w.w > 200 && w.y > 200 && w.y < trackDef.worldH/2);
        const innerBottom = trackDef.walls.find(w => w.w > 200 && w.y > trackDef.worldH/2);
        if (innerTop && innerBottom) {
            const midTop    = innerTop.y  / 2;
            const midBottom = (innerBottom.y + trackDef.worldH) / 2;
            c.beginPath(); c.moveTo(100, midTop);    c.lineTo(trackDef.worldW-100, midTop);    c.stroke();
            c.beginPath(); c.moveTo(100, midBottom); c.lineTo(trackDef.worldW-100, midBottom); c.stroke();
        }
        c.setLineDash([]);

        // Walls
        for (const w of trackDef.walls) {
            // Shadow
            c.fillStyle = 'rgba(0,0,0,0.5)';
            c.fillRect(w.x+4, w.y+4, w.w, w.h);
            // Main
            c.fillStyle = th.wall;
            c.fillRect(w.x, w.y, w.w, w.h);
            // Highlight
            c.fillStyle = 'rgba(255,255,255,0.07)';
            c.fillRect(w.x, w.y, w.w, 3);
            c.fillRect(w.x, w.y, 3, w.h);
            // Dark edge
            c.fillStyle = th.wallDk;
            c.fillRect(w.x+w.w-3, w.y, 3, w.h);
            c.fillRect(w.x, w.y+w.h-3, w.w, 3);
        }

        // Decorations
        for (const d of trackDef.decorations) {
            switch(d.type) {
                case 'scrap':
                    c.fillStyle = '#554433';
                    c.fillRect(d.x-12, d.y-8,  24, 16);
                    c.fillStyle = '#443322';
                    c.fillRect(d.x-8,  d.y-5,  16, 10);
                    c.fillStyle = '#887755';
                    c.fillRect(d.x-4,  d.y-3,  8,  6);
                    break;
                case 'tire':
                    c.fillStyle = '#1a1a1a';
                    c.beginPath(); c.arc(d.x, d.y, 10, 0, Math.PI*2); c.fill();
                    c.strokeStyle = '#333'; c.lineWidth = 2;
                    c.stroke();
                    c.fillStyle = '#333';
                    c.beginPath(); c.arc(d.x, d.y, 4, 0, Math.PI*2); c.fill();
                    break;
                case 'machinery':
                    c.fillStyle = '#334455';
                    c.fillRect(d.x-20, d.y-12, 40, 24);
                    c.fillStyle = '#223344';
                    c.fillRect(d.x-14, d.y-8,  12, 16);
                    c.fillRect(d.x+2,  d.y-8,  12, 16);
                    c.fillStyle = '#556677';
                    c.fillRect(d.x-10, d.y-4,  8,  8);
                    c.fillRect(d.x+2,  d.y-4,  8,  8);
                    break;
            }
        }

        // Checkered finish line
        const gate = trackDef.lapGate;
        const sqSz = 12;
        for (let gy = gate.y; gy < gate.y+gate.h; gy += sqSz) {
            for (let gx = gate.x; gx < gate.x+gate.w; gx += sqSz) {
                const dark = ((Math.floor((gy-gate.y)/sqSz) + Math.floor((gx-gate.x)/sqSz)) % 2 === 0);
                c.fillStyle = dark ? '#fff' : '#000';
                c.fillRect(gx, gy, sqSz, sqSz);
            }
        }

        this.trackCanvas = tc;
    },

    // ── Draw frame ────────────────────────────────────────────────────────
    drawFrame(player, aiCars, trackDef, frame) {
        const ctx = this.ctx;
        const W = this.canvas.width, H = this.canvas.height;

        ctx.fillStyle = trackDef.theme.bg;
        ctx.fillRect(0, 0, W, H);

        ctx.save();
        ctx.translate(-Math.floor(this.camX), -Math.floor(this.camY));

        // Track
        if (this.trackCanvas) {
            ctx.drawImage(this.trackCanvas, 0, 0);
        }

        // Oil slicks
        for (const s of Weapons.oilSlicks) {
            ctx.globalAlpha = 0.25 + 0.05 * Math.sin(frame * 0.04);
            ctx.fillStyle   = '#002200';
            ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI*2); ctx.fill();
            ctx.globalAlpha = 1;
        }

        // Pickups
        for (const p of Weapons.pickups) {
            if (!p.active) continue;
            const glow = 0.6 + 0.4 * Math.sin(p.glow);
            ctx.shadowBlur  = 12 * glow;
            ctx.shadowColor = p.type === 'repair' ? '#00ff66'
                            : p.type === 'weapon' ? '#ff8800'
                            : '#00ccff';
            ctx.fillStyle   = p.type === 'repair' ? '#00cc44'
                            : p.type === 'weapon' ? '#ff6600'
                            : '#00aadd';
            ctx.fillRect(p.x - 10, p.y - 10, 20, 20);
            ctx.shadowBlur  = 0;

            // Icon
            ctx.fillStyle = '#fff';
            ctx.font = '12px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(
                p.type === 'repair' ? '✚' : p.type === 'weapon' ? '★' : '⚡',
                p.x, p.y
            );
        }

        // Boost pads already baked, but draw animated arrows
        for (const b of Weapons.boostPads) {
            const alpha = 0.5 + 0.5 * Math.abs(Math.sin(frame * 0.1));
            ctx.globalAlpha = alpha;
            ctx.fillStyle = '#00ffcc';
            ctx.fillRect(b.x + (frame*2 % b.w), b.y, 8, b.h);
            ctx.globalAlpha = 1;
        }

        // Obstacles
        for (const o of Weapons.obstacles) {
            if (o.dead) continue;
            const flash = o.flash > 0;
            if (o.type === 'barrel') {
                // Shadow
                ctx.fillStyle = 'rgba(0,0,0,0.4)';
                ctx.beginPath(); ctx.ellipse(o.x+3, o.y+3, 14, 10, 0, 0, Math.PI*2); ctx.fill();
                // Body
                ctx.fillStyle = flash ? '#ffffff' : '#cc2200';
                ctx.beginPath(); ctx.arc(o.x, o.y, 13, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = flash ? '#ffaaaa' : '#991100';
                ctx.fillRect(o.x-10, o.y-2, 20, 4);
                ctx.fillRect(o.x-10, o.y-6, 20, 2);
                ctx.fillRect(o.x-10, o.y+4, 20, 2);
                // Skull icon
                ctx.fillStyle = '#ffdddd';
                ctx.font = '10px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('☠', o.x, o.y);
            } else {
                // Crate
                ctx.fillStyle = 'rgba(0,0,0,0.4)';
                ctx.fillRect(o.x-14, o.y-10, 32, 24);
                ctx.fillStyle = flash ? '#ffffff' : '#8B6914';
                ctx.fillRect(o.x-16, o.y-12, 32, 24);
                ctx.fillStyle = flash ? '#ffeeaa' : '#6B4F10';
                ctx.fillRect(o.x-16, o.y-12, 32, 4);
                ctx.fillRect(o.x-16, o.y+8,  32, 4);
                ctx.fillRect(o.x-16, o.y-12, 4,  24);
                ctx.fillRect(o.x+12, o.y-12, 4,  24);
            }
        }

        // Bullets / rockets
        for (const b of Weapons.bullets) {
            if (b.isRocket) {
                ctx.save();
                ctx.translate(b.x, b.y);
                ctx.rotate(Math.atan2(b.vy, b.vx));
                ctx.fillStyle = '#ff8800';
                ctx.fillRect(-8, -3, 16, 6);
                ctx.fillStyle = '#ff4400';
                ctx.fillRect(-8, -3, 6, 6);
                ctx.fillStyle = '#ffff00';
                ctx.fillRect(-12, -2, 5, 4);
                ctx.restore();
            } else {
                ctx.shadowBlur  = 6;
                ctx.shadowColor = b.col;
                ctx.fillStyle   = b.col;
                ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI*2); ctx.fill();
                ctx.shadowBlur  = 0;
            }
        }

        // Particles (world-space)
        ParticleSystem.draw(ctx);

        // Cars
        const allCars = [...aiCars, player];
        for (const car of allCars) {
            this.drawCar(ctx, car, frame);
        }

        ctx.restore(); // end world transform

        // CRT scanlines
        this.drawScanlines(ctx, W, H);
    },

    drawCar(ctx, car, frame) {
        if (car.dead) return;

        const x = car.x, y = car.y;
        const isFlash = car.hitFlash > 0 && (car.hitFlash % 2 === 0);

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.save();
        ctx.translate(x+4, y+4);
        ctx.rotate(car.angle);
        ctx.fillRect(-car.w/2, -car.h/2, car.w, car.h);
        ctx.restore();

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(car.angle);

        const col = isFlash ? '#ffffff' : car.col;

        // Body
        ctx.fillStyle = col;
        ctx.fillRect(-car.w/2, -car.h/2, car.w, car.h);

        // Cockpit / windshield
        ctx.fillStyle = isFlash ? '#ffffff' : 'rgba(100,200,255,0.6)';
        ctx.fillRect(car.w/2 - car.w*0.38, -car.h/2 + 2, car.w*0.32, car.h-4);

        // Wheels (4 corners)
        ctx.fillStyle = '#1a1a1a';
        const wr = 4, wl = 7;
        ctx.fillRect(-car.w/2-wr, -car.h/2-wr, wl, wr+1);
        ctx.fillRect(-car.w/2-wr, car.h/2-1,   wl, wr+1);
        ctx.fillRect(car.w/2-wl+wr, -car.h/2-wr, wl, wr+1);
        ctx.fillRect(car.w/2-wl+wr, car.h/2-1,   wl, wr+1);

        // Exhaust / nitro boost effect
        if (car.nitro > 10 && Physics.speed(car) > 2) {
            ctx.fillStyle = '#00ccff';
            ctx.fillRect(-car.w/2 - 12, -3, 10, 6);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-car.w/2 - 8, -1, 5, 2);
        }

        // Damage marks (scratches)
        if (car.damageState !== 'ok') {
            ctx.strokeStyle = car.damageState === 'critical' ? '#ff3300' : '#888';
            ctx.lineWidth   = 1;
            for (const m of car.damageFrames) {
                ctx.save();
                ctx.translate(m.dx, m.dy);
                ctx.rotate(m.angle);
                ctx.beginPath();
                ctx.moveTo(-m.len/2, 0);
                ctx.lineTo(m.len/2, 0);
                ctx.stroke();
                ctx.restore();
            }
            // Fire on critical
            if (car.damageState === 'critical' && frame % 4 < 2) {
                ctx.fillStyle = '#ff6600';
                ctx.fillRect(-6, -car.h/2 - 4, 8, 6);
            }
        }

        ctx.restore();

        // HP bar (world-space, above car)
        const barW = car.w + 10;
        const barX = x - barW/2;
        const barY = y - car.h/2 - 10;
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(barX, barY, barW, 4);
        const hpPct = car.hp / car.maxHP;
        ctx.fillStyle = hpPct > 0.5 ? '#22dd44' : hpPct > 0.25 ? '#ffaa00' : '#ff2200';
        ctx.fillRect(barX, barY, barW * hpPct, 4);
    },

    // ── HUD (screen-space) ─────────────────────────────────────────────────
    drawHUD(player, trackDef, frame) {
        const ctx = this.ctx;
        const W = this.canvas.width, H = this.canvas.height;

        // Joystick indicator (mobile)
        if (Input.joystick.active) {
            ctx.globalAlpha = 0.3;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth   = 2;
            ctx.beginPath();
            ctx.arc(Input.joystick.x, Input.joystick.y, 50, 0, Math.PI*2);
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.15)';
            ctx.beginPath();
            ctx.arc(Input.joystick.currX, Input.joystick.currY, 24, 0, Math.PI*2);
            ctx.fill();
            ctx.globalAlpha = 1;
        }

        // ── Top-left HUD panel ─────────────────────────────────────────────
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(10, 10, 200, 95);
        ctx.strokeStyle = '#00ccff44';
        ctx.lineWidth = 1;
        ctx.strokeRect(10, 10, 200, 95);

        ctx.fillStyle = '#00ccff';
        ctx.font      = '11px "Press Start 2P", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        ctx.fillText(`LAP ${player.laps}/${trackDef.laps}`, 20, 20);

        // HP bar
        ctx.fillStyle = '#555';
        ctx.fillRect(20, 42, 160, 10);
        const hpPct = player.hp / player.maxHP;
        ctx.fillStyle = hpPct > 0.5 ? '#22dd44' : hpPct > 0.25 ? '#ffaa00' : '#ff2200';
        ctx.fillRect(20, 42, 160 * hpPct, 10);
        ctx.fillStyle = '#fff';
        ctx.font = '7px "Press Start 2P", monospace';
        ctx.fillText('HP', 20, 56);

        // Nitro bar
        ctx.fillStyle = '#555';
        ctx.fillRect(20, 68, 160, 10);
        ctx.fillStyle = '#00ccff';
        ctx.fillRect(20, 68, 160 * (player.nitro/100), 10);
        ctx.shadowBlur  = player.nitro > 20 ? 8 : 0;
        ctx.shadowColor = '#00ccff';
        ctx.fillStyle   = '#fff';
        ctx.font = '7px "Press Start 2P", monospace';
        ctx.fillText('NITRO', 20, 82);
        ctx.shadowBlur  = 0;

        // Weapon indicator
        const wNames = ['BULLETS','RAPID','HEAVY','ROCKETS'];
        ctx.fillStyle = '#ff8800';
        ctx.font      = '7px "Press Start 2P", monospace';
        ctx.fillText(wNames[player.weaponLevel] || 'BULLETS', 100, 82);

        // Speed (lower right)
        const spd = Math.floor(Physics.speed(player) * 18);
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(W-120, H-50, 110, 40);
        ctx.fillStyle = '#00ccff';
        ctx.font      = '14px "Press Start 2P", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${spd}`, W-20, H-32);
        ctx.font = '7px "Press Start 2P", monospace';
        ctx.fillText('KM/H', W-20, H-16);
    },

    drawScanlines(ctx, W, H) {
        ctx.globalAlpha = 0.04;
        ctx.fillStyle   = '#000000';
        for (let y = 0; y < H; y += 3) {
            ctx.fillRect(0, y, W, 1);
        }
        ctx.globalAlpha = 1;

        // Vignette
        const grad = ctx.createRadialGradient(W/2, H/2, H*0.3, W/2, H/2, H*0.9);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.45)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
    }
};
