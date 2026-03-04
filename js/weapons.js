'use strict';

const Weapons = {
    bullets:    [],
    obstacles:  [],   // barrels + crates (live instances)
    oilSlicks:  [],
    pickups:    [],
    boostPads:  [],

    // ── Init from track definition ─────────────────────────────────────────
    initTrack(trackDef) {
        this.bullets = [];

        this.obstacles = trackDef.obstacles.map(o => ({
            ...o,
            hp:    o.type === 'barrel' ? CONFIG.BARREL_HP : CONFIG.CRATE_HP,
            dead:  false,
            flash: 0
        }));

        this.oilSlicks = trackDef.oilSlicks.map(s => ({ ...s }));

        this.pickups = trackDef.pickups.map(p => ({ ...p, active: true, glow: 0 }));

        this.boostPads = trackDef.boostPads.map(b => ({ ...b }));
    },

    // ── Fire a bullet/rocket from a car toward a target ───────────────────
    fireFrom(car, target) {
        this.fireFromAI(car, target, 0);
    },

    // AI variant — accepts an aim scatter offset in radians
    fireFromAI(car, target, scatter = 0) {
        const isRocket = car.weaponLevel >= 3;
        const cfg      = isRocket ? CONFIG.ROCKET : CONFIG.BULLET;
        const fireRate = car.weaponLevel >= 2
            ? Math.floor(cfg.fireRate * 0.65)
            : cfg.fireRate;

        if (car.fireCooldown > 0) return;

        const baseAngle = Math.atan2(target.y - car.y, target.x - car.x);
        const angle     = baseAngle + scatter;

        this.bullets.push({
            x:       car.x + Math.cos(angle) * car.radius,
            y:       car.y + Math.sin(angle) * car.radius,
            vx:      Math.cos(angle) * cfg.speed,
            vy:      Math.sin(angle) * cfg.speed,
            life:    cfg.life,
            damage:  cfg.damage + (car.weaponLevel >= 2 ? 6 : 0),
            radius:  cfg.radius,
            col:     cfg.color,
            owner:   car,
            isRocket,
            trail:   []
        });

        car.fireCooldown = fireRate;
        ParticleSystem.emit(car.x, car.y, 'spark', 3);
    },

    // ── Player input fire (auto-aim within range) ──────────────────────────
    playerFire(player, aiCars) {
        const range = CONFIG.AUTO_AIM_RANGE
                    + (player.weaponLevel >= 3 ? 200 : 0);

        // Find nearest living AI in range
        let nearest = null, minDist = range;
        for (const ai of aiCars) {
            if (ai.dead) continue;
            const d = Physics.dist(player.x, player.y, ai.x, ai.y);
            if (d < minDist) { minDist = d; nearest = ai; }
        }

        if (nearest) this.fireFrom(player, nearest);
    },

    // ── Update projectiles ─────────────────────────────────────────────────
    updateBullets(allCars) {
        this.bullets = this.bullets.filter(b => {
            b.x += b.vx; b.y += b.vy; b.life--;

            // Rocket trail
            if (b.isRocket) {
                ParticleSystem.emit(b.x, b.y, 'fire', 2);
            }

            if (b.life <= 0) return false;

            // Check hit on cars
            for (const car of allCars) {
                if (car === b.owner || car.dead) continue;
                if (Physics.dist(b.x, b.y, car.x, car.y) < car.radius + b.radius) {
                    car.takeDamage(b.damage);
                    if (b.isRocket) this._rocketSplash(b.x, b.y, allCars, b.owner);
                    return false;
                }
            }

            // Check hit on obstacles
            for (const obs of this.obstacles) {
                if (obs.dead) continue;
                if (Physics.dist(b.x, b.y, obs.x, obs.y) < 18 + b.radius) {
                    obs.hp -= b.damage;
                    obs.flash = 8;
                    if (obs.hp <= 0) this._destroyObstacle(obs, allCars);
                    return false;
                }
            }

            return true;
        });
    },

    _rocketSplash(x, y, allCars, owner) {
        ParticleSystem.explosion(x, y, true);
        for (const car of allCars) {
            if (car === owner || car.dead) continue;
            const d = Physics.dist(x, y, car.x, car.y);
            if (d < CONFIG.ROCKET_SPLASH) {
                car.takeDamage(CONFIG.ROCKET_SPLASH_DMG * (1 - d/CONFIG.ROCKET_SPLASH));
            }
        }
        // Also damage nearby obstacles
        for (const obs of this.obstacles) {
            if (obs.dead) continue;
            const d = Physics.dist(x, y, obs.x, obs.y);
            if (d < CONFIG.ROCKET_SPLASH) {
                obs.hp -= CONFIG.ROCKET_SPLASH_DMG;
                if (obs.hp <= 0) this._destroyObstacle(obs, allCars);
            }
        }
    },

    _destroyObstacle(obs, allCars) {
        obs.dead = true;
        if (obs.type === 'barrel') {
            ParticleSystem.explosion(obs.x, obs.y, true);
            // Chain: damage nearby cars + obstacles
            for (const car of allCars) {
                if (car.dead) continue;
                const d = Physics.dist(obs.x, obs.y, car.x, car.y);
                if (d < CONFIG.BARREL_EXPL_RADIUS) {
                    car.takeDamage(CONFIG.BARREL_EXPL_DMG * (1 - d/CONFIG.BARREL_EXPL_RADIUS));
                    // Knockback
                    const a = Math.atan2(car.y-obs.y, car.x-obs.x);
                    car.velX += Math.cos(a) * 5;
                    car.velY += Math.sin(a) * 5;
                }
            }
            // Chain reaction to nearby barrels
            for (const other of this.obstacles) {
                if (other === obs || other.dead || other.type !== 'barrel') continue;
                if (Physics.dist(obs.x, obs.y, other.x, other.y) < CONFIG.BARREL_EXPL_RADIUS) {
                    setTimeout(() => {
                        if (!other.dead) { other.hp = 0; this._destroyObstacle(other, allCars); }
                    }, 120);
                }
            }
        } else {
            // Crate — just debris
            ParticleSystem.explosion(obs.x, obs.y, false);
            ParticleSystem.emit(obs.x, obs.y, 'debris', 10);
        }
    },

    // ── Oil slick effect ───────────────────────────────────────────────────
    applyOilSlicks(car) {
        let onOil = false;
        for (const s of this.oilSlicks) {
            if (Physics.dist(car.x, car.y, s.x, s.y) < s.r) {
                onOil = true;
                car.grip = Math.min(0.99, car.grip + 0.04);
                if (Physics.speed(car) > 2 && car.spin <= 0 && Math.random() < 0.04) {
                    car.spin = 18;
                    ParticleSystem.oilHit(car.x, car.y);
                }
                break;
            }
        }
        if (!onOil) car.grip = car.baseGrip;
    },

    // ── Pickup collection ──────────────────────────────────────────────────
    checkPickups(car, onCollect) {
        for (const p of this.pickups) {
            if (!p.active) continue;
            if (Physics.dist(car.x, car.y, p.x, p.y) < 32) {
                p.active = false;
                onCollect(p.type);
                // Respawn after 12 seconds
                setTimeout(() => { p.active = true; }, 12000);
            }
            p.glow = (p.glow + 0.05) % (Math.PI * 2);
        }
    },

    // ── Boost pads ────────────────────────────────────────────────────────
    checkBoostPads(car) {
        for (const b of this.boostPads) {
            if (Physics.circleRect(car.x, car.y, car.radius, b)) {
                car.velX += Math.cos(b.angle) * 2.5;
                car.velY += Math.sin(b.angle) * 2.5;
                ParticleSystem.emit(car.x, car.y, 'spark', 4);
            }
        }
    },

    // ── Lap gate check ────────────────────────────────────────────────────
    checkLap(car, trackDef, onLap) {
        if (car.x > trackDef.lapTriggerX) car.canLap = true;
        if (car.canLap && Physics.pointInRect(car.x, car.y, trackDef.lapGate)) {
            car.laps++;
            car.canLap = false;
            onLap(car);
        }
    },

    update(allCars) {
        this.updateBullets(allCars);
        this.obstacles.forEach(o => { if (o.flash > 0) o.flash--; });
    }
};
