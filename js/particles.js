'use strict';

// ─── Particle ────────────────────────────────────────────────────────────────
class Particle {
    constructor(x, y, type) {
        this.x = x; this.y = y;
        this.type = type;
        this.dead = false;

        switch(type) {
            case 'spark':
                this.vx = (Math.random()-0.5) * 10;
                this.vy = (Math.random()-0.5) * 10;
                this.life = this.maxLife = 18 + Math.random()*12;
                this.col = Math.random() > 0.5 ? '#ffe066' : '#ff8800';
                this.size = 2 + Math.random()*2;
                break;
            case 'smoke':
                this.vx = (Math.random()-0.5) * 1.2;
                this.vy = -0.8 - Math.random()*0.8;
                this.life = this.maxLife = 40 + Math.random()*30;
                this.col = '#888';
                this.size = 6 + Math.random()*8;
                break;
            case 'fire':
                this.vx = (Math.random()-0.5) * 4;
                this.vy = -2 - Math.random()*3;
                this.life = this.maxLife = 20 + Math.random()*15;
                this.col = Math.random() > 0.5 ? '#ff4400' : '#ffaa00';
                this.size = 5 + Math.random()*7;
                break;
            case 'debris':
                this.vx = (Math.random()-0.5) * 9;
                this.vy = (Math.random()-0.5) * 9;
                this.life = this.maxLife = 30 + Math.random()*20;
                this.col = Math.random() > 0.5 ? '#886644' : '#554433';
                this.size = 3 + Math.random()*4;
                this.vr = (Math.random()-0.5) * 0.3;
                this.rot = Math.random() * Math.PI * 2;
                break;
            case 'dust':
                this.vx = (Math.random()-0.5) * 2;
                this.vy = (Math.random()-0.5) * 2;
                this.life = this.maxLife = 25 + Math.random()*15;
                this.col = '#aa9977';
                this.size = 4 + Math.random()*6;
                break;
            case 'blood': // Oil spray
                this.vx = (Math.random()-0.5) * 8;
                this.vy = (Math.random()-0.5) * 8;
                this.life = this.maxLife = 20 + Math.random()*10;
                this.col = '#224400';
                this.size = 4 + Math.random()*4;
                break;
        }
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vx *= 0.93;
        this.vy *= 0.93;
        this.life--;
        if (this.rot !== undefined) this.rot += this.vr;
        if (this.life <= 0) this.dead = true;
    }

    draw(ctx) {
        const alpha = this.life / this.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.col;
        if (this.type === 'debris') {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(this.rot);
            ctx.fillRect(-this.size/2, -this.size/2, this.size, this.size);
            ctx.restore();
        } else {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size * alpha + 1, 0, Math.PI*2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }
}

// ─── ParticleSystem ───────────────────────────────────────────────────────────
const ParticleSystem = {
    particles: [],

    emit(x, y, type, count) {
        for (let i = 0; i < count; i++) {
            this.particles.push(new Particle(x, y, type));
        }
    },

    explosion(x, y, big = false) {
        const n = big ? 1 : 0;
        this.emit(x, y, 'fire',   big ? 18 : 10);
        this.emit(x, y, 'spark',  big ? 24 : 14);
        this.emit(x, y, 'debris', big ? 16 : 8);
        this.emit(x, y, 'smoke',  big ? 20 : 10);
    },

    bulletHit(x, y) {
        this.emit(x, y, 'spark', 6);
        this.emit(x, y, 'smoke', 2);
    },

    tireDust(x, y) {
        this.emit(x, y, 'dust', 2);
    },

    oilHit(x, y) {
        this.emit(x, y, 'blood', 5);
    },

    update() {
        this.particles = this.particles.filter(p => {
            p.update();
            return !p.dead;
        });
    },

    draw(ctx) {
        this.particles.forEach(p => p.draw(ctx));
    },

    clear() {
        this.particles = [];
    }
};
