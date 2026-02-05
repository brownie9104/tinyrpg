(function () {
    window.MugRPG = window.MugRPG || {};
    window.MugRPG.Data = window.MugRPG.Data || {};

    window.MugRPG.Data.StatusEffects = {
        POISON: { id: 'poison', color: '#19d819ff', label: '', isDoT: true, tickInterval: 1000 },
        BURN: { id: 'burn', color: '#ff0000', label: '', isDoT: true, tickInterval: 500 },
        FREEZE: { id: 'freeze', color: '#19c5c5ff', label: 'FROZEN', cc: true }, // CC = Crowd Control (Stops action)
        STUN: { id: 'stun', color: '#ffff00', label: 'STUNNED', cc: true },
        SLOW: { id: 'slow', color: '#aaaaaa', label: 'SLOWED', speedMod: 2.0 } // 2x delay
    };
})();
