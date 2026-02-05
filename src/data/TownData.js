(function () {
    window.MugRPG = window.MugRPG || {};
    window.MugRPG.Data = window.MugRPG.Data || {};

    window.MugRPG.Data.Towns = {
        BeginnerTown: {
            id: 'BeginnerTown',
            name: '시작의 마을',
            biome: 'plains',
            minDistFromCenter: 0,
            maxDistFromCenter: 5,
            radius: 8,
            requiredLevel: 1,
            npcs: [
                { id: 'Elder', x: 0, y: -2 },
                { id: 'Merchant', x: 2, y: 0 },
                { id: 'Healer', x: -2, y: 0 },
                { id: 'StoryGuide_Beginner', x: 1, y: 1 }
            ],
            shops: ['general_store', 'weapon_store']
        },
        DesertOutpost: {
            id: 'DesertOutpost',
            name: '사막 전초기지',
            biome: 'desert',
            minDistFromCenter: 40,
            maxDistFromCenter: 60,
            radius: 6,
            requiredLevel: 10,
            npcs: [
                { id: 'DesertMerchant', x: 0, y: 0 },
                { id: 'Mercenary', x: 2, y: 2 },
                { id: 'StoryGuide_Desert', x: -1, y: -1 },
                { id: 'JobInstructor', x: 2, y: -2 },
                { id: 'Healer', x: -2, y: -2 }
            ],
            shops: ['desert_gear']
        },
        SnowVillage: {
            id: 'SnowVillage',
            name: '설원 마을',
            biome: 'snow_field', // Needs to be added to BiomeData
            minDistFromCenter: 80,
            maxDistFromCenter: 120,
            radius: 6,
            requiredLevel: 25,
            npcs: [
                { id: 'IceWizard', x: 0, y: 0 },
                { id: 'StoryGuide_Snow', x: 1, y: 1 },
                { id: 'Healer', x: -2, y: 0 }
            ],
            shops: ['winter_gear']
        },
        CapitalCity: {
            id: 'CapitalCity',
            name: '왕도',
            biome: 'plains',
            minDistFromCenter: 150,
            maxDistFromCenter: 200,
            radius: 12,
            requiredLevel: 40,
            npcs: [
                { id: 'King', x: 0, y: -4 },
                { id: 'GrandWizard', x: -4, y: 0 },
                { id: 'RoyalMerchant', x: 4, y: 0 },
                { id: 'StoryGuide_Capital', x: 2, y: 2 },
                { id: 'Healer', x: -2, y: -2 }
            ],
            shops: ['royal_armory', 'magic_shop']
        }
    };

    window.MugRPG.Data.ShopLists = {
        general_store: ['Potion', 'RecallScroll'],
        weapon_store: ['WoodenSword', 'Shield', 'LeatherArmor'],
        desert_gear: ['Potion', 'Scroll_DesertOutpost', 'IronSword', 'IronArmor', 'IronShield'],
        winter_gear: ['Potion', 'Scroll_SnowVillage', 'SteelSword', 'SteelArmor'], // Placeholder
        royal_armory: ['MithrilSword', 'MithrilArmor'], // Placeholder
        magic_shop: ['Potion', 'ManaRing', 'MagicStaff']
    };
})();
