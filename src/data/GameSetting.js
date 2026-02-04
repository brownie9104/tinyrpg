(function () {
    window.MugRPG = window.MugRPG || {};
    window.MugRPG.Settings = {
        // Game Balance
        ExpMultiplier: 1.0,
        MonsterHpMultiplier: 1.0,
        MonsterAtkMultiplier: 1.0,

        // Player Stat Scaling (Per 1 Stat Point)
        StatScalings: {
            Str: { Atk: 2, MaxHp: 2 },
            Dex: { Atk: 2, Crit: 0.03 }, // 3%
            Wis: { Atk: 3, Cdr: 0.02 }   // 2%
        },

        // Per Level Scaling
        LevelScaling: {
            MaxHp: 2,
            Atk: 1,
            Def: 1
        },

        // Test Mode
        TestMode: false
    };
})();
