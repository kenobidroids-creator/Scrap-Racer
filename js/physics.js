'use strict';

const Physics = {

    // Resolve a moving object against an array of wall rects.
    // Mutates obj.velX, obj.velY, returns true if any collision.
    resolveWalls(obj, walls, pad = 14) {
        let hit = false;
        for (const w of walls) {
            // X-axis test
            if (obj.x + obj.velX + pad > w.x && obj.x + obj.velX - pad < w.x + w.w &&
                obj.y + pad > w.y && obj.y - pad < w.y + w.h) {
                obj.velX *= CONFIG.WALL_BOUNCE;
                hit = true;
            }
            // Y-axis test
            if (obj.x + pad > w.x && obj.x - pad < w.x + w.w &&
                obj.y + obj.velY + pad > w.y && obj.y + obj.velY - pad < w.y + w.h) {
                obj.velY *= CONFIG.WALL_BOUNCE;
                hit = true;
            }
        }
        return hit;
    },

    // Push two circular objects apart on collision.
    resolveCarCollision(a, b) {
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        const minDist = a.radius + b.radius;

        if (dist < minDist && dist > 0) {
            const nx = dx / dist;
            const ny = dy / dist;

            // Relative velocity along collision normal
            const rv = (a.velX - b.velX) * nx + (a.velY - b.velY) * ny;
            const impulse = rv * CONFIG.CAR_PUSH * 0.5;

            a.velX -= nx * impulse;
            a.velY -= ny * impulse;
            b.velX += nx * impulse;
            b.velY += ny * impulse;

            // Separate overlap
            const overlap = (minDist - dist) * 0.5;
            a.x += nx * overlap;
            a.y += ny * overlap;
            b.x -= nx * overlap;
            b.y -= ny * overlap;

            return true;
        }
        return false;
    },

    // Lateral (drift) physics for a car-like object
    applyCarPhysics(obj) {
        const sn = Math.sin(obj.angle);
        const cs = Math.cos(obj.angle);
        const lateral = obj.velX * (-sn) + obj.velY * cs;
        obj.velX -= (-sn) * lateral * (1 - obj.grip);
        obj.velY -= cs    * lateral * (1 - obj.grip);
        obj.velX *= CONFIG.FRICTION;
        obj.velY *= CONFIG.FRICTION;
    },

    // Speed of a car object
    speed(obj) {
        return Math.sqrt(obj.velX*obj.velX + obj.velY*obj.velY);
    },

    // Angle wrap to [-π, π]
    wrapAngle(a) {
        while (a < -Math.PI) a += Math.PI * 2;
        while (a >  Math.PI) a -= Math.PI * 2;
        return a;
    },

    // Is point (px,py) inside rect?
    pointInRect(px, py, r) {
        return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
    },

    // Does circle at (cx,cy) with radius r overlap rect?
    circleRect(cx, cy, cr, r) {
        const nearX = Math.max(r.x, Math.min(cx, r.x + r.w));
        const nearY = Math.max(r.y, Math.min(cy, r.y + r.h));
        const dx = cx - nearX, dy = cy - nearY;
        return dx*dx + dy*dy < cr*cr;
    },

    dist(ax, ay, bx, by) {
        const dx = ax-bx, dy = ay-by;
        return Math.sqrt(dx*dx + dy*dy);
    }
};
