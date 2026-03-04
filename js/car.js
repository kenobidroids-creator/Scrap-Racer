'use strict';

// ─── Car ─────────────────────────────────────────────────────────────────────
class Car {
    constructor(cfg) {
        this.x       = cfg.x      || 0;
        this.y       = cfg.y      || 0;
        this.angle   = cfg.angle  || 0;
        this.velX    = 0;
        this.velY    = 0;
        this.spin    = 0; // spin frames from oil slick

        // Template stats (can be modified by upgrades)
        this.power   = cfg.power;
        this.turn    = cfg.turn;
        this.grip    = cfg.grip;
        this.baseGrip= cfg.grip;
        this.maxHP   = cfg.maxHP;
        this.hp      = cfg.maxHP;

        this.w       = cfg.w;
        this.h       = cfg.h;
        this.radius  = cfg.radius;
        this.col     = cfg.col;

        // Weapon state
        this.weaponLevel  = 0;      // 0=bullets, 3=rockets
        this.fireCooldown = 0;
        this.nitro        = 0;      // 0–100

        // Status
        this.dead        = false;
        this.isPlayer    = false;

        // Cosmetic – damage overlays
        this.damageFrames = []; // scratch marks as {dx,dy,angle,len}

        // Lap state
        this.laps       = 0;
        this.canLap     = false;

        // Hit flash
        this.hitFlash   = 0;

        // Smoke cooldown
        this.smokeTick  = 0;
    }

    get damageState() {
        const pct = this.hp / this.maxHP;
        if (pct > 0.6) return 'ok';
        if (pct > 0.3) return 'damaged';
        return 'critical';
    }

    takeDamage(amount) {
        if (this.dead) return;
        this.hp = Math.max(0, this.hp - amount);
        this.hitFlash = 8;

        // Add a scratch mark
        if (this.damageFrames.length < 8) {
            this.damageFrames.push({
                dx: (Math.random()-0.5) * this.w * 0.8,
                dy: (Math.random()-0.5) * this.h * 0.8,
                angle: Math.random() * Math.PI,
                len: 4 + Math.random()*8
            });
        }

        if (this.hp <= 0) {
            this.dead = true;
            ParticleSystem.explosion(this.x, this.y, true);
        } else {
            ParticleSystem.bulletHit(this.x, this.y);
        }
    }

    heal(amount) {
        this.hp = Math.min(this.maxHP, this.hp + amount);
    }

    update(walls) {
        if (this.dead) return;

        // Spin from oil
        if (this.spin > 0) { this.angle += 0.35; this.spin--; }

        // Smoke when damaged
        this.smokeTick++;
        const smokeRate = this.damageState === 'critical' ? 6 : 18;
        if (this.smokeTick >= smokeRate && this.damageState !== 'ok') {
            ParticleSystem.emit(this.x, this.y, 'smoke', 1);
            this.smokeTick = 0;
        }

        // Tire dust when sliding
        if (Physics.speed(this) > 4) {
            const lat = Math.abs(
                this.velX * Math.sin(-this.angle) + this.velY * Math.cos(this.angle)
            );
            if (lat > 2.5) {
                ParticleSystem.tireDust(
                    this.x - Math.cos(this.angle) * this.w * 0.4,
                    this.y - Math.sin(this.angle) * this.w * 0.4
                );
            }
        }

        Physics.applyCarPhysics(this);
        Physics.resolveWalls(this, walls, this.radius);

        this.x += this.velX;
        this.y += this.velY;

        if (this.fireCooldown > 0) this.fireCooldown--;
        if (this.hitFlash > 0) this.hitFlash--;

        // Nitro passive recharge (not when using)
        if (this.nitro < 100) this.nitro = Math.min(100, this.nitro + 0.05);
    }

    reset(spawn) {
        this.x = spawn.x; this.y = spawn.y; this.angle = spawn.angle || 0;
        this.velX = 0; this.velY = 0; this.spin = 0;
        this.hp = this.maxHP; this.dead = false;
        this.laps = 0; this.canLap = false;
        this.nitro = 0; this.fireCooldown = 0;
        this.hitFlash = 0; this.damageFrames = [];
        this.grip = this.baseGrip;
    }
}

// ─── Factory helpers ──────────────────────────────────────────────────────────

function createPlayer(vehicleKey, upgrades, spawn) {
    const t = CONFIG.VEHICLES[vehicleKey];
    const u = upgrades;
    const c = new Car({
        x: spawn.x, y: spawn.y, angle: spawn.angle || 0,
        power:  t.power  + CONFIG.UPG.engine.bonus[u.engine],
        turn:   t.turn   + CONFIG.UPG.handling.bonus[u.handling],
        grip:   Math.min(0.97, t.grip + CONFIG.UPG.handling.bonus[u.handling] * 0.5),
        maxHP:  t.maxHP  + CONFIG.UPG.armor.bonus[u.armor],
        w: t.w, h: t.h, radius: t.radius, col: t.col
    });
    c.isPlayer    = true;
    c.vehicleKey  = vehicleKey;
    c.weaponLevel = u.weapons;
    return c;
}

function createAI(def, spawn) {
    const c = new Car({
        x: spawn.x, y: spawn.y, angle: spawn.angle || 0,
        power: def.power, turn: def.turn, grip: def.grip,
        maxHP: def.maxHP, w: def.w, h: def.h, radius: def.radius, col: def.col
    });
    c.weaponLevel = 1 + Math.floor(Math.random() * 2);
    return c;
}
