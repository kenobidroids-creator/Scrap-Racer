'use strict';

// ─── Game State ───────────────────────────────────────────────────────────────
const Game = {
    // Persistent save-like state
    state: {
        cash:         0,
        trackIdx:     0,
        vehicleKey:   'scout',
        ownedVehicles:['scout'],
        upgrades:     { engine:0, armor:0, weapons:0, handling:0 }
    },

    // Runtime race vars
    player:   null,
    aiCars:   [],
    trackDef: null,
    frame:    0,
    running:  false,
    paused:   false,
    earnedCash: 0,

    // RAF handle
    _rafId: null,
    _lastTime: 0,
    _fpsInterval: 1000 / CONFIG.FPS,

    // ── Setup ─────────────────────────────────────────────────────────────
    init() {
        const canvas  = document.getElementById('gameCanvas');
        const overlay = document.getElementById('overlay');

        Renderer.init(canvas);
        Input.init(canvas);
        UI.init(overlay, this.state);

        // Wire UI callbacks
        UI.onTrackSelect = (idx) => this.startRace(idx);

        // Resize
        this._resize();
        window.addEventListener('resize', () => this._resize());

        // Pause on Esc / P
        window.addEventListener('keydown', e => {
            if ((e.code === 'Escape' || e.code === 'KeyP') && this.running && !this.paused) {
                this.pause();
            }
        });

        UI.showMenu();
    },

    _resize() {
        const canvas = document.getElementById('gameCanvas');
        canvas.width  = window.innerWidth;
        canvas.height = window.innerHeight;
    },

    // ── Start Race ────────────────────────────────────────────────────────
    startRace(trackIdx) {
        this.state.trackIdx = trackIdx;
        this.trackDef       = TRACKS[trackIdx];
        this.frame          = 0;
        this.earnedCash     = 0;
        this.running        = false;
        this.paused         = false;

        // Create player
        const spawn = this.trackDef.spawnPoints[0];
        this.player = createPlayer(this.state.vehicleKey, this.state.upgrades, spawn);

        // Create AIs
        const aiDefs = CONFIG.AI_DEFS[trackIdx];
        this.aiCars  = aiDefs.map((def, i) =>
            createAI(def, this.trackDef.spawnPoints[i+1] || spawn)
        );

        // Init weapon / obstacle system for this track
        Weapons.initTrack(this.trackDef);
        ParticleSystem.clear();

        // Bake track rendering
        Renderer.bakeTrack(this.trackDef);

        // Countdown then start loop
        UI.showCountdown(() => {
            this.running = true;
            this._lastTime = performance.now();
            this._loop(this._lastTime);
        });
    },

    stop() {
        this.running = false;
        if (this._rafId) { cancelAnimationFrame(this._rafId); this._rafId = null; }
    },

    pause() {
        this.paused = true;
        UI.showPause();
    },

    resume() {
        this.paused = false;
        this._lastTime = performance.now();
        this._loop(this._lastTime);
    },

    // ── Game Loop (FPS-capped) ────────────────────────────────────────────
    _loop(time) {
        if (!this.running || this.paused) return;
        this._rafId = requestAnimationFrame(t => this._loop(t));

        const elapsed = time - this._lastTime;
        if (elapsed < this._fpsInterval) return;
        this._lastTime = time - (elapsed % this._fpsInterval);

        this._update();
    },

    _update() {
        this.frame++;
        const track = this.trackDef;

        // ── Input + player movement ────────────────────────────────────────
        Input.applyToPlayer(this.player);

        // ── Player physics ─────────────────────────────────────────────────
        Weapons.applyOilSlicks(this.player);
        this.player.update(track.walls);
        Weapons.checkBoostPads(this.player);

        // ── Auto-fire ─────────────────────────────────────────────────────
        if (this.frame % 3 === 0) { // check every 3 frames
            Weapons.playerFire(this.player, this.aiCars);
        }

        // ── AI update + physics ────────────────────────────────────────────
        for (const ai of this.aiCars) {
            if (ai.dead) continue;
            Weapons.applyOilSlicks(ai);
            ai.update(track.walls);
            Weapons.checkBoostPads(ai);
        }
        AI.updateAll(this.aiCars, this.player, track, this.state.trackIdx, this.frame);

        // ── Weapons + obstacles ────────────────────────────────────────────
        Weapons.update([this.player, ...this.aiCars]);

        // ── Pickups ────────────────────────────────────────────────────────
        Weapons.checkPickups(this.player, (type) => {
            switch(type) {
                case 'repair': this.player.heal(35); break;
                case 'weapon':
                    this.player.weaponLevel = Math.min(3, this.player.weaponLevel + 1);
                    break;
                case 'nitro':
                    this.player.nitro = 100;
                    ParticleSystem.emit(this.player.x, this.player.y, 'spark', 10);
                    break;
            }
        });

        // ── Lap tracking (player) ──────────────────────────────────────────
        Weapons.checkLap(this.player, track, () => {
            this.earnedCash += CONFIG.LAP_CASH;
        });

        // ── Lap tracking (AI — for position calc) ─────────────────────────
        for (const ai of this.aiCars) {
            if (!ai.dead) Weapons.checkLap(ai, track, () => {});
        }

        // ── Kill cash ─────────────────────────────────────────────────────
        for (const ai of this.aiCars) {
            if (ai.dead && !ai._cashGiven) {
                ai._cashGiven    = true;
                this.earnedCash += CONFIG.KILL_CASH;
            }
        }

        // ── Particles ─────────────────────────────────────────────────────
        ParticleSystem.update();

        // ── Camera ────────────────────────────────────────────────────────
        Renderer.updateCamera(this.player);

        // ── Draw ──────────────────────────────────────────────────────────
        Renderer.drawFrame(this.player, this.aiCars, track, this.frame);
        Renderer.drawHUD(this.player, track, this.frame);

        // ── End conditions ─────────────────────────────────────────────────
        const playerWon  = this.player.laps >= track.laps;
        const playerDead = this.player.dead;

        if (playerWon || playerDead) {
            this.running = false;
            const totalCash = this.earnedCash + (playerWon ? CONFIG.WIN_CASH : 0);
            this.state.cash += totalCash;
            setTimeout(() => {
                UI.showResult(playerWon, totalCash, this.player.laps, track.laps);
            }, 800);
        }
    }
};

// Boot when DOM ready
window.addEventListener('DOMContentLoaded', () => Game.init());
