(function () {
    window.MugRPG = window.MugRPG || {};
    window.MugRPG.Data = window.MugRPG.Data || {};

    window.MugRPG.Data.Quests = {
        'kill_rabbits': {
            id: 'kill_rabbits',
            tier: 1,
            name: "토끼 사냥",
            desc: "고기를 얻기 위해 토끼 3마리를 사냥하세요.",
            target: 'Rabbit',
            count: 3,
            reward: { gold: 50, exp: 20, item: 'meat_rabbit' }
        },
        'collect_mucus': {
            id: 'collect_mucus',
            tier: 1,
            type: 'collect',
            name: "슬라임 연구",
            desc: "슬라임 점액 5개를 수집하세요.",
            target: 'slime_mucus',
            count: 5,
            reward: { gold: 100, exp: 50, item: 'shoes_cloth' }
        },
        'kill_slimes': {
            id: 'kill_slimes',
            tier: 1,
            name: "슬라임 제어",
            desc: "마을 근처의 슬라임 5마리를 처치하세요.",
            target: 'Slime',
            count: 5,
            reward: { gold: 80, exp: 30, item: 'slime_gel' }
        },
        'kill_rats': {
            id: 'kill_rats',
            tier: 1,
            name: "쥐 박멸",
            desc: "거대 쥐 5마리를 처치하세요.",
            target: 'GiantRat',
            count: 5,
            reward: { gold: 100, exp: 50 }
        },
        'kill_wolves': {
            id: 'kill_wolves',
            tier: 2,
            name: "늑대의 위협",
            desc: "늑대 3마리를 처치하세요.",
            target: 'Wolf',
            count: 3,
            reward: { gold: 150, exp: 80, item: 'meat_rabbit' }
        },
        'kill_goblins': {
            id: 'kill_goblins',
            tier: 2,
            name: "고블린 슬레이어",
            desc: "고블린 3마리를 처치하세요.",
            target: 'Goblin',
            count: 3,
            reward: { gold: 200, exp: 100, item: 'potion' }
        },
        'kill_orcs': {
            id: 'kill_orcs',
            tier: 3,
            name: "오크 침공",
            desc: "야생의 오 트 2마리를 처치하세요.",
            target: 'Orc',
            count: 2,
            reward: { gold: 300, exp: 150, item: 'axe_orc' }
        }
    };
})();
