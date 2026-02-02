(function () {
    window.MugRPG = window.MugRPG || {};
    window.MugRPG.Data = window.MugRPG.Data || {};

    window.MugRPG.Data.Quests = {
        'kill_rabbits': {
            id: 'kill_rabbits',
            tier: 1,
            name: "Rabbit Hunt",
            desc: "Hunt 3 Rabbits for meat.",
            target: 'Rabbit',
            count: 3,
            reward: { gold: 50, exp: 20, item: 'meat_rabbit' }
        },
        'collect_mucus': {
            id: 'collect_mucus',
            tier: 1,
            type: 'collect',
            name: "Slime Research",
            desc: "Collect 5 Slime Mucus.",
            target: 'slime_mucus',
            count: 5,
            reward: { gold: 100, exp: 50, item: 'shoes_cloth' }
        },
        'kill_slimes': {
            id: 'kill_slimes',
            tier: 1,
            name: "Slime Control",
            desc: "Kill 5 Slimes near town.",
            target: 'Slime',
            count: 5,
            reward: { gold: 80, exp: 30, item: 'slime_gel' }
        },
        'kill_rats': {
            id: 'kill_rats',
            tier: 1,
            name: "Rat Exterminator",
            desc: "Kill 5 Giant Rats.",
            target: 'Giant Rat',
            count: 5,
            reward: { gold: 100, exp: 50 }
        },
        'kill_wolves': {
            id: 'kill_wolves',
            tier: 2,
            name: "Wolf Threat",
            desc: "Kill 3 Wolves.",
            target: 'Wolf',
            count: 3,
            reward: { gold: 150, exp: 80, item: 'meat_rabbit' }
        },
        'kill_goblins': {
            id: 'kill_goblins',
            tier: 2,
            name: "Goblin Slayer",
            desc: "Kill 3 Goblins.",
            target: 'Goblin',
            count: 3,
            reward: { gold: 200, exp: 100, item: 'potion' }
        },
        'kill_orcs': {
            id: 'kill_orcs',
            tier: 3,
            name: "Orc Invasion",
            desc: "Defeat 2 Orcs in the wild.",
            target: 'Orc',
            count: 2,
            reward: { gold: 300, exp: 150, item: 'axe_orc' }
        }
    };
})();
