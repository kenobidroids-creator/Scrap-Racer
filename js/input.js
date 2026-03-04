'use strict';

// ─── Input ────────────────────────────────────────────────────────────────────
const Input = {
    keys: {},
    joystick: { active: false, x: 0, y: 0, currX: 0, currY: 0 },

    init(canvas) {
        // Keyboard
        window.addEventListener('keydown', e => {
            this.keys[e.code] = true;
            if (e.code === 'Space') e.preventDefault();
        });
        window.addEventListener('keyup', e => {
            this.keys[e.code] = false;
        });

        // Touch / pointer joystick — anchored at touch-down point, drag to steer
        canvas.addEventListener('pointerdown', e => {
            this.joystick.active = true;
            this.joystick.x      = e.clientX;
            this.joystick.y      = e.clientY;
            this.joystick.currX  = e.clientX;
            this.joystick.currY  = e.clientY;
        });
        canvas.addEventListener('pointermove', e => {
            if (this.joystick.active) {
                this.joystick.currX = e.clientX;
                this.joystick.currY = e.clientY;
            }
        });
        window.addEventListener('pointerup', () => {
            this.joystick.active = false;
        });
    },

    // Apply input to player car each frame.
    // Matches the original index-proper_fun.html feel exactly:
    //   - Turn is proportional (diff * turnSpeed), never snaps
    //   - Throttle scales with joystick distance, no hard speed cap (friction limits naturally)
    //   - Nitro is ONLY manual: Shift key on desktop. No auto-nitro.
    applyToPlayer(player) {
        if (player.dead || player.spin > 0) return;

        // ── Touch joystick ────────────────────────────────────────────────────
        if (this.joystick.active) {
            const dx   = this.joystick.currX - this.joystick.x;
            const dy   = this.joystick.currY - this.joystick.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist > 5) {
                // Proportional steer toward drag direction — same as original
                const targetAngle = Math.atan2(dy, dx);
                const diff        = Physics.wrapAngle(targetAngle - player.angle);
                player.angle     += diff * player.turn;

                // Throttle proportional to drag distance — no speed cap, friction handles it
                const f = Math.min(dist / 50, 1) * player.power;
                player.velX += Math.cos(player.angle) * f;
                player.velY += Math.sin(player.angle) * f;
            }
        }

        // ── Keyboard (WASD / Arrows) ──────────────────────────────────────────
        // Same proportional feel: turning is a fraction per frame, not instant.
        const K    = this.keys;
        const fwd  = K['KeyW']     || K['ArrowUp'];
        const back = K['KeyS']     || K['ArrowDown'];
        const left = K['KeyA']     || K['ArrowLeft'];
        const rght = K['KeyD']     || K['ArrowRight'];
        const boost= K['ShiftLeft']|| K['ShiftRight'];

        if (left) player.angle -= player.turn * 0.6;
        if (rght) player.angle += player.turn * 0.6;

        if (fwd) {
            let pwr = player.power;
            // Nitro: explicit Shift only — burns nitro, no passive activation
            if (boost && player.nitro > 0) {
                pwr         *= 2;
                player.nitro = Math.max(0, player.nitro - 1.2);
            }
            // No speed cap — same as original. Friction (0.97) limits top speed naturally.
            player.velX += Math.cos(player.angle) * pwr;
            player.velY += Math.sin(player.angle) * pwr;
        }
        if (back) {
            player.velX -= Math.cos(player.angle) * player.power * 0.5;
            player.velY -= Math.sin(player.angle) * player.power * 0.5;
        }
    }
};
