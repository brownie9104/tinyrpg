(function () {
    window.MugRPG = window.MugRPG || {};
    window.MugRPG.Data = window.MugRPG.Data || {};

    const IMPASSABLE_BG = '#080808ff';

    window.MugRPG.Data.MapTiles = {
        // Biome / Terrain Tiles
        deep_water: { type: 'deep_water', char: '~', color: 'rgba(46, 111, 155, 1)', blocked: true, biome: 'water' },
        water: { type: 'water', char: '~', color: '#0077be', blocked: true, biome: 'water' },
        sand: { type: 'sand', char: '.', color: '#db4', blocked: false, biome: 'coast' },
        mountain_high: { type: 'mountain_high', char: '^', color: '#eee', blocked: true, biome: 'mountain', backColor: IMPASSABLE_BG },
        mountain: { type: 'mountain', char: '^', color: '#654', blocked: true, biome: 'mountain', backColor: IMPASSABLE_BG },
        desert: { type: 'desert', char: '.', color: '#ed9', blocked: false, biome: 'desert' },
        wasteland: { type: 'wasteland', char: ',', color: '#986', blocked: false, biome: 'wasteland' },
        grass: { type: 'grass', char: '.', color: '#6a6', blocked: false, biome: 'plains' },
        forest: { type: 'forest', char: 'T', color: '#080', blocked: false, blocksSight: true, biome: 'forest' },
        jungle: { type: 'jungle', char: '&', color: '#050', blocked: false, blocksSight: true, biome: 'jungle' },

        // Town Tiles
        town_floor: { type: 'town_floor', char: '.', color: '#aaa', blocked: false, biome: 'town' },
        gate: { type: 'gate', char: '+', color: '#853', blocked: false, biome: 'town' },
        wall: { type: 'wall', char: 'X', color: '#666', blocked: true, blocksSight: true, biome: 'town', backColor: IMPASSABLE_BG },
        house_wall: { type: 'house_wall', char: '#', color: '#a86', blocked: true, blocksSight: true, biome: 'town', backColor: IMPASSABLE_BG },
        road: { type: 'road', char: '.', color: '#C2B280', blocked: false, biome: 'road' },

        // Dungeon Tiles
        dungeon_ground: { type: 'dungeon_ground', char: '.', color: '#322', blocked: false, biome: 'dungeon_entrance' },
        entrance: { type: 'entrance', char: '>', color: '#f0f', blocked: false, biome: 'dungeon_entrance', isEntrance: true },
        stairs_up: { type: 'stairs_up', char: '<', color: '#fff', blocked: false, biome: 'dungeon', isExit: true },
        // stairs_down: { type: 'stairs_down', char: '>', color: '#fff', blocked: false, biome: 'dungeon' }, // Not explicitly used yet but good to have

        // Generic Dungeon (often overridden by biome config, but defaults here)
        dungeon_floor: { type: 'floor', char: '.', color: '#222', blocked: false, biome: 'dungeon' },
        dungeon_wall: { type: 'wall', char: '#', color: '#444', blocked: true, blocksSight: true, biome: 'dungeon', backColor: IMPASSABLE_BG },

        // Objects
        chest: { type: 'chest', char: '=', color: '#fd0', blocked: false, isChest: true },
        bonfire: { type: 'bonfire', char: 'F', color: '#f50', blocked: false }
    };

})();
