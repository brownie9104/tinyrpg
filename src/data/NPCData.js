(function () {
    window.MugRPG = window.MugRPG || {};
    window.MugRPG.Data = window.MugRPG.Data || {};

    window.MugRPG.Data.NPCs = [
        {
            id: 'elder',
            name: "Village Elder",
            type: 'quest',
            offset: { x: 0, y: 0 }, // Relative center
            dialogs: ["Welcome to our safe haven.", "The dungeon lies to the far east.", "Be careful out there."],
            config: { questType: 'kill', color: '#f4e', minTier: 1, maxTier: 2, maxQuests: 2 }
        },
        {
            id: 'merchant',
            name: "Merchant",
            type: 'merchant',
            offset: { x: 4, y: 2 },
            dialogs: ["I have the finest goods!", "Potions? Swords? You name it!", "Gold moves the world, friend."],
            config: {}
        },
        {
            id: 'villager',
            name: "Villager",
            type: 'villager',
            offset: { x: -3, y: -3 },
            dialogs: ["It's peaceful here.", "Did you see the monsters outside?", "I wish I was an adventurer like you."],
            config: {}
        },
        {
            id: 'slime_researcher',
            name: "Slime Researcher",
            type: 'quest',
            offset: { x: 2, y: -4 },
            dialogs: ["Slimes are fascinating creatures.", "I need more samples for my research.", "Have you seen any unique slimes?"],
            config: { questType: 'collect', color: '#4ee', minTier: 1, maxTier: 1, maxQuests: 2 }
        }
    ];
})();
