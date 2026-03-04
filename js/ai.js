'use strict';

const AI = {

    // Main update — called each frame for each AI car
    update(car, player, trackDef, trackIdx, frame) {
        if (car.dead) return;
        const diff = CONFIG.AI_DIFF[trackIdx];

        // ── Waypoint following ────────────────────────────────────────────────
        const wp = trackDef.waypoints;
        if (!car._wpIdx) car._wpIdx = 0;

        const target = wp[car._wpIdx];
        const dToWp  = Physics.dist(car.x, car.y, target.x, target.y);
        if (dToWp < 160) car._wpIdx = (car._wpIdx + 1) % wp.length;

        // Steer toward waypoint
        let desired = Math.atan2(target.y - car.y, target.x - car.x);
        let diff2   = Physics.wrapAngle(desired - car.angle);

        // Rubber-band: if far behind player, speed up; if ahead, slow slightly
        const dToPlayer = Physics.dist(car.x, car.y, player.x, player.y);
        let powerMult   = 1.0;
        if (player.laps > car.laps || (player.laps === car.laps && dToPlayer > 300)) {
            powerMult = 1 + diff.rbForce * Math.min(dToPlayer / 300, 2);
        } else if (car.laps > player.laps && dToPlayer < 200) {
            powerMult = 0.90;
        }

        if (car.spin <= 0) {
            car.angle += diff2 * car.turn;
        }

        // Apply power
        const spd = Physics.speed(car);
        if (spd < 10) {
            car.velX += Math.cos(car.angle) * car.power * powerMult;
            car.velY += Math.sin(car.angle) * car.power * powerMult;
        }

        // Nitro: spend when available and going fast
        if (car.nitro > 20 && spd > 3 && Math.random() < 0.02) {
            car.velX += Math.cos(car.angle) * car.power * 1.5;
            car.velY += Math.sin(car.angle) * car.power * 1.5;
            car.nitro -= 5;
        }

        // ── Shooting at player ────────────────────────────────────────────────
        // Use per-car fireCooldown (on the Car class) instead of global frame modulo.
        // This prevents all AIs firing simultaneously on the same frame.
        if (!player.dead && car.fireCooldown <= 0) {
            const dToPlayer = Physics.dist(car.x, car.y, player.x, player.y);

            // Don't fire while point-blank ramming (would be too punishing)
            if (dToPlayer > diff.minShootDist) {
                // Effective max shoot range — shorter than bullet lifetime to avoid sniping
                const maxRange = car.weaponLevel >= 3 ? 700 : 500;

                if (dToPlayer < maxRange) {
                    // Aim scatter: inaccuracy grows with distance
                    const distFactor  = Math.min(dToPlayer / maxRange, 1);
                    const scatter     = diff.aimScatter * distFactor * (Math.random() - 0.5) * 2;

                    Weapons.fireFromAI(car, player, scatter);
                    car.fireCooldown = diff.fireRate + Math.floor(Math.random() * 20);
                }
            }
        }
    },

    // Update all AI cars
    updateAll(aiCars, player, trackDef, trackIdx, frame) {
        const diff = CONFIG.AI_DIFF[trackIdx];
        aiCars.forEach(ai => AI.update(ai, player, trackDef, trackIdx, frame));

        // Car-car collisions among AIs and player
        const allCars = [player, ...aiCars];
        for (let i = 0; i < allCars.length; i++) {
            for (let j = i+1; j < allCars.length; j++) {
                const hit = Physics.resolveCarCollision(allCars[i], allCars[j]);
                if (hit) {
                    // Only deal damage on genuinely hard hits
                    const spd = Physics.speed(allCars[i]) + Physics.speed(allCars[j]);
                    if (spd > diff.collDmgThresh) {
                        const dmg = (spd - diff.collDmgThresh) * diff.collDmgMult;
                        allCars[i].takeDamage(dmg);
                        allCars[j].takeDamage(dmg);
                    }
                }
            }
        }
    }
};
