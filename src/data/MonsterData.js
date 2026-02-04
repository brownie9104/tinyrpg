(function () {
    window.MugRPG = window.MugRPG || {};
    window.MugRPG.Data = window.MugRPG.Data || {};

    window.MugRPG.Data.Monsters = {
        Rabbit: { name: '토끼', char: 'r', color: '#a85', hp: 50, attack: 2, exp: 2, moveDelay: 800, aggro: false, skill: 100, respawnTime: 10000, loot: [{ id: 'meat_rabbit', chance: 0.5 }] },
        Slime: {
            name: '슬라임', char: 's', color: '#4d4', hp: 80, attack: 3, exp: 4, moveDelay: 1200, aggro: true, skill: 100, respawnTime: 10000,
            loot: [
                { id: 'slime_gel', chance: 0.4 },
                { id: 'slime_mucus', chance: 0.5 },
                { id: 'shoes_slime', chance: 0.1 }
            ]
        },
        KingSlime: {
            name: '킹 슬라임', char: 'K', color: '#2b2', hp: 800, attack: 25, exp: 500, moveDelay: 1500, aggro: true, skill: 200, respawnTime: 60000,
            loot: [{ id: 'ring_slime', chance: 1.0 }] // Guaranteed Drop
        },
        GiantRat: { name: '거대 쥐', char: 'r', color: '#888', hp: 60, attack: 4, exp: 7, moveDelay: 600, aggro: false, skill: 100, respawnTime: 10000, loot: [] },
        GiantRatKing: {
            name: '거대 쥐들의 왕', char: 'R', color: '#555', hp: 600, attack: 30, exp: 400, moveDelay: 500, aggro: true, skill: 100, respawnTime: 60000, // Uses normal attack for now until buff logic refined
            loot: [{ id: 'dagger_rat', chance: 1.0 }]
        },
        Goblin: { name: '고블린', char: 'g', color: '#484', hp: 100, attack: 6, exp: 15, moveDelay: 1000, aggro: true, skill: 100, respawnTime: 10000, loot: [{ id: 'potion', chance: 0.2 }] },
        Wolf: { name: '늑대', char: 'w', color: '#888', hp: 120, attack: 8, exp: 20, moveDelay: 500, aggro: true, skill: 100, respawnTime: 10000, loot: [] },
        Orc: { name: '오크', char: 'O', color: '#484', hp: 200, attack: 12, exp: 35, moveDelay: 1200, aggro: true, skill: 100, respawnTime: 15000, loot: [{ id: 'axe_orc', chance: 0.1 }] },
        Skeleton: { name: '스켈레톤', char: 'S', color: '#eee', hp: 150, attack: 10, exp: 25, moveDelay: 1000, aggro: true, skill: 100, respawnTime: 15000, loot: [] },
        Troll: { name: '트롤', char: 'T', color: '#080', hp: 400, attack: 20, exp: 80, moveDelay: 2000, aggro: true, skill: 100, respawnTime: 30000, loot: [] },
        GoblinArcher: { name: '고블린 궁수', char: 'a', color: '#484', hp: 90, attack: 5, exp: 18, ai: 'ranged', moveDelay: 1000, aggro: true, skill: 101, respawnTime: 10000, loot: [{ id: 'bow_goblin', chance: 0.1 }] },
        Spider: { name: '거미', char: 's', color: '#444', hp: 110, attack: 9, exp: 22, moveDelay: 600, aggro: true, skill: 100, respawnTime: 10000, loot: [] },
        Bear: { name: '곰', char: 'B', color: '#840', hp: 300, attack: 25, exp: 50, moveDelay: 1500, aggro: true, skill: 53, respawnTime: 20000, loot: [] },
        Scarecrow: { name: '허수아비', char: 'T', color: '#ea4', hp: 9999, attack: 0, exp: 0, moveDelay: 99999, aggro: false, skill: 100, ai: 'dummy', respawnTime: 1, loot: [] },
        IceWolf: { name: '설원 늑대', char: 'w', color: '#adf', hp: 200, attack: 15, exp: 40, moveDelay: 500, aggro: true, skill: 100, respawnTime: 12000, loot: [] },
        Yeti: { name: '예티', char: 'Y', color: '#fff', hp: 600, attack: 30, exp: 100, moveDelay: 1500, aggro: true, skill: 100, respawnTime: 25000, loot: [] },
        SandWorm: { name: '샌드웜', char: 'S', color: '#db4', hp: 350, attack: 25, exp: 45, moveDelay: 1200, aggro: true, skill: 100, respawnTime: 15000, loot: [] },
        Scorpion: { name: '전갈', char: 's', color: '#c90', hp: 280, attack: 30, exp: 40, moveDelay: 800, aggro: true, skill: 100, respawnTime: 12000, loot: [] },
        FireElemental: { name: '불의 정령', char: 'E', color: '#f40', hp: 600, attack: 45, exp: 120, moveDelay: 1000, aggro: true, skill: 2, respawnTime: 20000, loot: [] }, // Uses Fireball skill (ID 2)
        Ent: { name: '엔트', char: 'T', color: '#351', hp: 1200, attack: 50, exp: 200, moveDelay: 2000, aggro: true, skill: 100, respawnTime: 30000, loot: [] }
    };
})();
