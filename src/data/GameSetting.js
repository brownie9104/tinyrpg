(function () {
    window.MugRPG = window.MugRPG || {};
    window.MugRPG.Settings = {
        // Game Balance
        ExpMultiplier: 0.3,
        MonsterHpMultiplier: 2.5,
        MonsterAtkMultiplier: 1.5,

        // Regeneration System
        TickDuration: 3000, // 3 seconds per tick
        BaseHpRegen: 0.05, // 5% per tick
        BaseMpRegen: 0.03, // 3% per tick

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
