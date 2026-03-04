'use strict';

const CONFIG = {
    // Rendering
    FPS: 60,

    // Physics — friction matches original index-proper_fun.html (0.97)
    FRICTION: 0.97,
    WALL_BOUNCE: -0.45,
    CAR_PUSH: 1.4,

    // Weapons
    BULLET: { speed: 17, damage: 12, life: 55, fireRate: 14, color: '#ffe066', radius: 4 },
    ROCKET: { speed: 10,  damage: 40, life: 90, fireRate: 55, color: '#ff8800', radius: 6 },
    AUTO_AIM_RANGE: 520,
    ROCKET_SPLASH: 90,
    ROCKET_SPLASH_DMG: 25,

    // Obstacles
    BARREL_HP: 35,
    BARREL_EXPL_DMG: 55,
    BARREL_EXPL_RADIUS: 140,
    CRATE_HP: 60,
    CRATE_CASH: 120,

    // Economy
    LAP_CASH: 400,
    KILL_CASH: 320,
    WIN_CASH: 1200,
    PLACE_CASH: [1200, 700, 300, 100],

    // Car templates — handling values match index-proper_fun.html feel
    // power: 0.25, turn: 0.18, grip: 0.90 is the original "good feel" baseline
    VEHICLES: {
        scout: {
            name: 'SCOUT',
            desc: 'Speed > Strength',
            power: 0.25, turn: 0.18, grip: 0.90, maxHP: 100,
            w: 28, h: 14, radius: 14, col: '#e53e3e', cost: 0
        },
        bruiser: {
            name: 'BRUISER',
            desc: 'Built to destroy',
            power: 0.19, turn: 0.11, grip: 0.93, maxHP: 260,
            w: 42, h: 22, radius: 19, col: '#ed8936', cost: 2500
        },
        speedster: {
            name: 'SPEEDSTER',
            desc: 'Born to race',
            power: 0.30, turn: 0.20, grip: 0.86, maxHP: 70,
            w: 26, h: 12, radius: 13, col: '#ecc94b', cost: 4000
        }
    },

    // Upgrade tree: [lv0, lv1, lv2, lv3]
    UPG: {
        engine:   { label: 'ENGINE',   costs: [0,600,1500,3200],
                    descs: ['Stock','+ Speed','++ Speed','Turbocharged'],  bonus: [0,0.04,0.09,0.16] },
        armor:    { label: 'ARMOR',    costs: [0,450,1100,2600],
                    descs: ['Stock','Plating','Heavy Plate','Full Cage'], bonus: [0,25,60,130] },
        weapons:  { label: 'WEAPONS',  costs: [0,500,1300,2900],
                    descs: ['Bullets','Rapid Fire','Heavy Rounds','Rockets'], bonus: [0,1,2,3] },
        handling: { label: 'HANDLING', costs: [0,400,1000,2300],
                    descs: ['Stock','Tuned','Pro Tuned','Track Setup'], bonus: [0,0.02,0.045,0.075] }
    },

    // AI difficulty per track index
    // fireRate = frames between shots per-car (higher = slower). Each car tracks its own cooldown.
    // aimScatter = max random angle offset in radians (higher = less accurate)
    // minShootDist = won't fire if closer than this (no point-blank spam while ramming)
    // collDmgThresh / collDmgMult = collision damage only kicks in at high combined speed
    AI_DIFF: [
        { power: 0.22, turn: 0.10, fireRate: 110, aimScatter: 0.30, minShootDist: 80,  rbForce: 0.015, collDmgThresh: 9,  collDmgMult: 0.4 }, // track 0 - easy
        { power: 0.25, turn: 0.12, fireRate:  75, aimScatter: 0.18, minShootDist: 60,  rbForce: 0.025, collDmgThresh: 8,  collDmgMult: 0.6 }, // track 1 - medium
        { power: 0.28, turn: 0.14, fireRate:  50, aimScatter: 0.08, minShootDist: 40,  rbForce: 0.038, collDmgThresh: 7,  collDmgMult: 0.8 }  // track 2 - hard
    ],

    // AI car defs per track
    AI_DEFS: [
        [ // Track 0 - Scrap Yard
            { col:'#38a169', power:0.22, turn:0.10, grip:0.88, maxHP:110, w:30,h:16,radius:14 },
            { col:'#3182ce', power:0.19, turn:0.08, grip:0.92, maxHP:180, w:38,h:20,radius:17 },
            { col:'#805ad5', power:0.24, turn:0.11, grip:0.87, maxHP: 95, w:28,h:14,radius:13 }
        ],
        [ // Track 1 - Industrial
            { col:'#38a169', power:0.24, turn:0.11, grip:0.89, maxHP:110, w:30,h:16,radius:14 },
            { col:'#3182ce', power:0.20, turn:0.09, grip:0.93, maxHP:210, w:38,h:20,radius:17 },
            { col:'#805ad5', power:0.27, turn:0.13, grip:0.87, maxHP: 90, w:28,h:14,radius:13 }
        ],
        [ // Track 2 - Death Bowl
            { col:'#38a169', power:0.26, turn:0.13, grip:0.89, maxHP:120, w:30,h:16,radius:14 },
            { col:'#3182ce', power:0.22, turn:0.10, grip:0.93, maxHP:230, w:40,h:22,radius:18 },
            { col:'#805ad5', power:0.30, turn:0.15, grip:0.86, maxHP: 90, w:26,h:12,radius:13 }
        ]
    ]
};
