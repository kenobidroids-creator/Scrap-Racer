'use strict';

// ─── UI ───────────────────────────────────────────────────────────────────────
// Manages all non-game screens. Draws on an overlay <div> via innerHTML updates.
// For in-race HUD, Renderer.drawHUD is used (canvas-space).

const UI = {
    overlay: null,
    onStart: null,   // callbacks set by game.js
    onTrackSelect: null,
    onGarageClose: null,

    // Persistent state (passed in from game.js)
    state: null,     // reference to Game.state object

    init(overlay, gameState) {
        this.overlay = overlay;
        this.state   = gameState;
    },

    show(html) {
        this.overlay.innerHTML = html;
        this.overlay.style.display = 'flex';
    },

    hide() {
        this.overlay.style.display = 'none';
    },

    // ── Main Menu ─────────────────────────────────────────────────────────
    showMenu() {
        this.show(`
            <div class="menu-box">
                <div class="logo">SCRAP<br><span class="logo-accent">RACER</span></div>
                <div class="logo-sub">XBLA TRIBUTE</div>
                <div class="menu-sep"></div>
                <button class="btn btn-primary" id="btnRace">▶ RACE</button>
                <button class="btn" id="btnGarage">⚙ GARAGE</button>
                <div class="cash-display">CREDITS: $<span id="cashAmt">${this.state.cash}</span></div>
                <div class="controls-hint">WASD/ARROWS · SHIFT=BOOST · AUTO-AIM ON</div>
            </div>
        `);
        document.getElementById('btnRace').onclick   = () => this.showTrackSelect();
        document.getElementById('btnGarage').onclick = () => this.showGarage();
    },

    // ── Track Select ──────────────────────────────────────────────────────
    showTrackSelect() {
        const trackCards = TRACKS.map((t,i) => `
            <div class="track-card" id="tc${i}">
                <div class="track-name">${t.name}</div>
                <div class="track-desc">${t.desc}</div>
                <div class="track-info">
                    <span>${t.laps} LAPS</span>
                    <span>${['★☆☆','★★☆','★★★'][i]} DIFFICULTY</span>
                </div>
                <button class="btn btn-sm" onclick="UI._selectTrack(${i})">SELECT</button>
            </div>
        `).join('');

        this.show(`
            <div class="menu-box wide">
                <div class="screen-title">SELECT TRACK</div>
                <div class="track-grid">${trackCards}</div>
                <button class="btn btn-back" id="btnBack">◀ BACK</button>
            </div>
        `);
        document.getElementById('btnBack').onclick = () => this.showMenu();
    },

    _selectTrack(idx) {
        this.state.trackIdx = idx;
        this.hide();
        if (this.onTrackSelect) this.onTrackSelect(idx);
    },

    // ── Garage ────────────────────────────────────────────────────────────
    showGarage() {
        const u   = this.state.upgrades;
        const upg = CONFIG.UPG;
        const cash = this.state.cash;

        const upgradeRows = Object.entries(upg).map(([key, cfg]) => {
            const lvl  = u[key];
            const maxd = cfg.costs.length - 1;
            const nextCost = lvl < maxd ? cfg.costs[lvl+1] : null;
            const canBuy   = nextCost !== null && cash >= nextCost;
            const btnHtml  = nextCost !== null
                ? `<button class="btn btn-sm ${canBuy ? 'btn-buy' : 'btn-locked'}"
                    ${canBuy ? `onclick="UI._buyUpgrade('${key}')"` : 'disabled'}>
                    $${nextCost}
                   </button>`
                : `<span class="maxed">MAXED</span>`;

            const pips = Array.from({length: maxd}, (_,i) => `
                <div class="pip ${i < lvl ? 'pip-on' : ''}"></div>
            `).join('');

            return `
                <div class="upg-row">
                    <div class="upg-label">${cfg.label}</div>
                    <div class="upg-pips">${pips}</div>
                    <div class="upg-desc">${cfg.descs[lvl]}</div>
                    ${btnHtml}
                </div>
            `;
        }).join('');

        const veh = CONFIG.VEHICLES;
        const vehCards = Object.entries(veh).map(([key, v]) => {
            const owned    = cash >= v.cost || v.cost === 0 || this.state.ownedVehicles.includes(key);
            const selected = this.state.vehicleKey === key;
            return `
                <div class="veh-card ${selected ? 'veh-selected' : ''}">
                    <div class="veh-name" style="color:${v.col}">${v.name}</div>
                    <div class="veh-desc">${v.desc}</div>
                    ${selected ? `<div class="veh-badge">ACTIVE</div>`
                    : owned ? `<button class="btn btn-sm" onclick="UI._selectVehicle('${key}')">SELECT</button>`
                    : `<button class="btn btn-sm btn-buy" onclick="UI._buyVehicle('${key}')">$${v.cost}</button>`}
                </div>
            `;
        }).join('');

        this.show(`
            <div class="menu-box wide">
                <div class="screen-title">⚙ GARAGE</div>
                <div class="cash-display">CREDITS: $<span id="garageCash">${cash}</span></div>

                <div class="section-label">UPGRADES</div>
                <div class="upg-list">${upgradeRows}</div>

                <div class="section-label">VEHICLES</div>
                <div class="veh-grid">${vehCards}</div>

                <button class="btn btn-back" id="btnGarageBack">◀ BACK</button>
            </div>
        `);
        document.getElementById('btnGarageBack').onclick = () => this.showMenu();
    },

    _buyUpgrade(key) {
        const u    = this.state.upgrades;
        const cfg  = CONFIG.UPG[key];
        const lvl  = u[key];
        const maxd = cfg.costs.length - 1;
        if (lvl >= maxd) return;
        const cost = cfg.costs[lvl+1];
        if (this.state.cash < cost) return;
        this.state.cash   -= cost;
        this.state.upgrades[key]++;
        this.showGarage(); // refresh
    },

    _buyVehicle(key) {
        const v = CONFIG.VEHICLES[key];
        if (this.state.cash < v.cost) return;
        this.state.cash -= v.cost;
        this.state.ownedVehicles.push(key);
        this.state.vehicleKey = key;
        this.showGarage();
    },

    _selectVehicle(key) {
        this.state.vehicleKey = key;
        this.showGarage();
    },

    // ── Countdown ─────────────────────────────────────────────────────────
    showCountdown(cb) {
        let count = 3;
        const show = () => {
            if (count > 0) {
                this.show(`<div class="countdown">${count}</div>`);
                count--;
                setTimeout(show, 900);
            } else {
                this.show(`<div class="countdown go">GO!</div>`);
                setTimeout(() => { this.hide(); cb(); }, 600);
            }
        };
        show();
    },

    // ── Race Result ───────────────────────────────────────────────────────
    showResult(won, cashEarned, playerLaps, totalLaps) {
        const title = won ? '🏆 RACE OVER' : '💀 WRECKED';
        const sub   = won ? `COURSE CLEAR!` : `YOUR CAR WAS DESTROYED`;
        this.show(`
            <div class="menu-box">
                <div class="result-title ${won ? 'won' : 'lost'}">${title}</div>
                <div class="result-sub">${sub}</div>
                <div class="result-stat">LAPS: ${playerLaps}/${totalLaps}</div>
                <div class="result-cash">+ $${cashEarned} CREDITS</div>
                <div class="menu-sep"></div>
                <button class="btn btn-primary" id="btnRetry">▶ RETRY</button>
                <button class="btn" id="btnMenuResult">⌂ MENU</button>
            </div>
        `);
        document.getElementById('btnRetry').onclick   = () => this.onTrackSelect(this.state.trackIdx);
        document.getElementById('btnMenuResult').onclick = () => { this.state.cash += cashEarned; this.showMenu(); };
    },

    // ── Pause overlay ─────────────────────────────────────────────────────
    showPause() {
        this.show(`
            <div class="menu-box">
                <div class="screen-title">PAUSED</div>
                <button class="btn btn-primary" id="btnResume">▶ RESUME</button>
                <button class="btn" id="btnQuit">⌂ QUIT TO MENU</button>
            </div>
        `);
        document.getElementById('btnResume').onclick = () => { this.hide(); Game.resume(); };
        document.getElementById('btnQuit').onclick   = () => { this.showMenu(); Game.stop(); };
    }
};
