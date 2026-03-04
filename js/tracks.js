'use strict';

// Each track: walls (solid rects), waypoints (AI path), spawnPoints,
// lapTriggerX (right side x to arm lap), lapGate (rect to cross to score lap),
// obstacles, oilSlicks, pickups, boostPads, decorations, theme, worldW/H

const TRACKS = [
    // ─────────────────────────────────────────────
    // TRACK 0 — SCRAP YARD  (2400 × 1400)
    // Classic rectangle loop with two chicanes
    // ─────────────────────────────────────────────
    {
        name: 'SCRAP YARD',
        desc: 'Classic oval. Watch the chicane.',
        laps: 3,
        worldW: 2400, worldH: 1400,
        theme: {
            bg:     '#0e0c08',
            ground: '#1c1812',
            road:   '#2d2820',
            wall:   '#5a4a38',
            wallDk: '#3a3020',
            lineCol:'#666655'
        },

        walls: [
            // Outer boundary (30px thick)
            {x:80,  y:80,   w:2240, h:30},
            {x:80,  y:1290, w:2240, h:30},
            {x:80,  y:80,   w:30,   h:1240},
            {x:2290,y:80,   w:30,   h:1240},
            // Inner island
            {x:360, y:360,  w:1680, h:30},
            {x:360, y:1010, w:1680, h:30},
            {x:360, y:360,  w:30,   h:680},
            {x:2040,y:360,  w:30,   h:680},
            // Chicane A — juts down from inner top wall (top straight)
            {x:900, y:360,  w:30,   h:140},
            // Chicane B — juts up from outer bottom wall (bottom straight)
            {x:1380,y:1150, w:30,   h:140}
        ],

        waypoints: [
            {x:1200,y:220},
            {x:2160,y:220},
            {x:2160,y:700},
            {x:2160,y:1180},
            {x:1600,y:1180},
            {x:1000,y:1180}, // navigate chicane B
            {x:600, y:1180},
            {x:220, y:1180},
            {x:220, y:700},
            {x:220, y:220}
        ],

        spawnPoints: [
            {x:220, y:220,  angle:0},
            {x:220, y:275,  angle:0},
            {x:220, y:330,  angle:0},
            {x:220, y:385,  angle:0}
        ],

        lapTriggerX: 1100,
        lapGate: {x:110, y:95, w:30, h:265},

        obstacles: [
            {type:'barrel',x:600, y:220},{type:'barrel',x:1800,y:220},
            {type:'barrel',x:2160,y:520},{type:'barrel',x:2160,y:900},
            {type:'barrel',x:1500,y:1180},{type:'barrel',x:800,y:1180},
            {type:'barrel',x:220, y:900},{type:'barrel',x:220,y:520},
            {type:'barrel',x:1050,y:440},{type:'barrel',x:1050,y:940},
            {type:'crate', x:500, y:420},{type:'crate', x:1900,y:420},
            {type:'crate', x:1900,y:980},{type:'crate', x:500, y:980}
        ],

        oilSlicks: [
            {x:2160,y:220,r:65},{x:2160,y:1180,r:65},
            {x:220, y:1180,r:65},{x:220, y:220, r:50}
        ],

        pickups: [
            {type:'repair', x:220, y:700},
            {type:'weapon', x:2160,y:700},
            {type:'nitro',  x:1200,y:220}
        ],

        boostPads: [
            {x:1100,y:100, w:120,h:25, angle:0}
        ],

        decorations: [
            {type:'scrap',x:700, y:580},{type:'scrap',x:1200,y:680},
            {type:'scrap',x:1700,y:600},{type:'tire', x:420, y:520},
            {type:'tire', x:2010,y:520},{type:'tire', x:420, y:870},
            {type:'tire', x:2010,y:870}
        ]
    },

    // ─────────────────────────────────────────────
    // TRACK 1 — INDUSTRIAL COMPLEX  (3000 × 2000)
    // Bigger oval, 4 chicanes, narrow hairpin section
    // ─────────────────────────────────────────────
    {
        name: 'INDUSTRIAL',
        desc: 'Bigger, faster, meaner.',
        laps: 3,
        worldW: 3000, worldH: 2000,
        theme: {
            bg:     '#060810',
            ground: '#0e1420',
            road:   '#182030',
            wall:   '#304860',
            wallDk: '#1a2840',
            lineCol:'#335577'
        },

        walls: [
            // Outer boundary
            {x:80,  y:80,   w:2840,h:30},
            {x:80,  y:1890, w:2840,h:30},
            {x:80,  y:80,   w:30,  h:1840},
            {x:2890,y:80,   w:30,  h:1840},
            // Inner island
            {x:360, y:380,  w:2280,h:30},
            {x:360, y:1590, w:2280,h:30},
            {x:360, y:380,  w:30,  h:1240},
            {x:2640,y:380,  w:30,  h:1240},
            // Chicane A — top straight, juts down
            {x:900, y:380,  w:30,  h:160},
            // Chicane B — top straight, opposite side (outer wall jut)
            {x:1500,y:80,   w:30,  h:190},
            // Chicane C — bottom straight, juts up from inner
            {x:1200,y:1430, w:30,  h:160},
            // Chicane D — bottom straight, juts down from outer
            {x:1900,y:1700, w:30,  h:190},
            // Hairpin: narrow right-side section
            {x:2640,y:900,  w:150, h:30},
            {x:2790,y:900,  w:30,  h:300},
            {x:2640,y:1200, w:150, h:30}
        ],

        waypoints: [
            {x:1500,y:230},
            {x:2750,y:230},
            {x:2750,y:600},
            {x:2750,y:900},
            {x:2750,y:1400},
            {x:2750,y:1750},
            {x:1500,y:1750},
            {x:500, y:1750},
            {x:220, y:1200},
            {x:220, y:600},
            {x:220, y:230}
        ],

        spawnPoints: [
            {x:220, y:230,  angle:0},
            {x:220, y:290,  angle:0},
            {x:220, y:350,  angle:0},
            {x:220, y:410,  angle:0}
        ],

        lapTriggerX: 1500,
        lapGate: {x:110, y:95, w:30, h:290},

        obstacles: [
            {type:'barrel',x:600, y:230},{type:'barrel',x:2400,y:230},
            {type:'barrel',x:2750,y:700},{type:'barrel',x:2750,y:1400},
            {type:'barrel',x:2400,y:1750},{type:'barrel',x:800,y:1750},
            {type:'barrel',x:220, y:1400},{type:'barrel',x:220, y:700},
            {type:'barrel',x:1050,y:500},{type:'barrel',x:1800,y:500},
            {type:'barrel',x:1500,y:1750},{type:'barrel',x:1400,y:1500},
            {type:'crate', x:500, y:520},{type:'crate', x:2500,y:520},
            {type:'crate', x:2500,y:1480},{type:'crate', x:500, y:1480},
            {type:'crate', x:1400,y:700},{type:'crate', x:1700,y:700}
        ],

        oilSlicks: [
            {x:2750,y:230,r:80},{x:2750,y:1750,r:80},
            {x:220, y:1750,r:70},{x:220, y:230, r:70},
            {x:1400,y:1600,r:55}
        ],

        pickups: [
            {type:'repair', x:220, y:985},
            {type:'weapon', x:2750,y:985},
            {type:'nitro',  x:1500,y:230},
            {type:'nitro',  x:1500,y:1750}
        ],

        boostPads: [
            {x:400, y:100, w:160,h:25, angle:0},
            {x:2200,y:1865,w:160,h:25,angle:0}
        ],

        decorations: [
            {type:'machinery',x:800, y:900},{type:'machinery',x:1800,y:900},
            {type:'machinery',x:1300,y:985},{type:'scrap',x:700,y:500},
            {type:'scrap',x:2200,y:500},{type:'scrap',x:2200,y:1480},
            {type:'scrap',x:700, y:1480},{type:'tire',x:430,y:520},
            {type:'tire',x:430, y:1480},{type:'tire',x:2610,y:520},
            {type:'tire',x:2610,y:1480}
        ]
    },

    // ─────────────────────────────────────────────
    // TRACK 2 — DEATH BOWL  (1800 × 1200)
    // Small arena — pure carnage, 5 laps
    // ─────────────────────────────────────────────
    {
        name: 'DEATH BOWL',
        desc: 'Small arena. Maximum carnage.',
        laps: 5,
        worldW: 1800, worldH: 1200,
        theme: {
            bg:     '#100008',
            ground: '#1a0010',
            road:   '#280018',
            wall:   '#602040',
            wallDk: '#3a1028',
            lineCol:'#884466'
        },

        walls: [
            // Outer boundary
            {x:80,  y:80,   w:1640,h:30},
            {x:80,  y:1090, w:1640,h:30},
            {x:80,  y:80,   w:30,  h:1040},
            {x:1690,y:80,   w:30,  h:1040},
            // Inner island (small)
            {x:400, y:380,  w:1000,h:30},
            {x:400, y:790,  w:1000,h:30},
            {x:400, y:380,  w:30,  h:440},
            {x:1370,y:380,  w:30,  h:440},
            // Extra wall spurs — makes it chaotic
            {x:80,  y:580,  w:160, h:30},
            {x:1560,y:580,  w:160, h:30},
            {x:700, y:80,   w:30,  h:180},
            {x:1000,y:940,  w:30,  h:150}
        ],

        waypoints: [
            {x:900, y:230},
            {x:1600,y:230},
            {x:1600,y:590},
            {x:1600,y:950},
            {x:900, y:950},
            {x:220, y:950},
            {x:220, y:590},
            {x:220, y:230}
        ],

        spawnPoints: [
            {x:220, y:230,  angle:0},
            {x:220, y:290,  angle:0},
            {x:220, y:350,  angle:0},
            {x:220, y:400,  angle:0}
        ],

        lapTriggerX: 800,
        lapGate: {x:110, y:95, w:30, h:285},

        obstacles: [
            // Dense obstacle layout for carnage
            {type:'barrel',x:500, y:230},{type:'barrel',x:1300,y:230},
            {type:'barrel',x:1600,y:590},{type:'barrel',x:1600,y:950},
            {type:'barrel',x:1100,y:950},{type:'barrel',x:600, y:950},
            {type:'barrel',x:220, y:950},{type:'barrel',x:220, y:590},
            {type:'barrel',x:550, y:430},{type:'barrel',x:1230,y:430},
            {type:'barrel',x:550, y:740},{type:'barrel',x:1230,y:740},
            {type:'barrel',x:900, y:585},
            {type:'crate', x:480, y:420},{type:'crate', x:1350,y:420},
            {type:'crate', x:480, y:760},{type:'crate', x:1350,y:760},
            {type:'crate', x:900, y:230}
        ],

        oilSlicks: [
            {x:1600,y:230,r:60},{x:1600,y:950,r:60},
            {x:220, y:950,r:60},{x:220, y:230,r:50},
            {x:900, y:590,r:70}
        ],

        pickups: [
            {type:'repair', x:900, y:230},
            {type:'repair', x:900, y:950},
            {type:'weapon', x:220, y:590},
            {type:'weapon', x:1600,y:590},
            {type:'nitro',  x:630, y:590},
            {type:'nitro',  x:1170,y:590}
        ],

        boostPads: [
            {x:400, y:100, w:100,h:25, angle:0},
            {x:1300,y:1065,w:100,h:25,angle:0}
        ],

        decorations: [
            {type:'scrap',x:600, y:580},{type:'scrap',x:1200,y:580},
            {type:'tire', x:430, y:410},{type:'tire', x:1340,y:410},
            {type:'tire', x:430, y:760},{type:'tire', x:1340,y:760}
        ]
    }
];
