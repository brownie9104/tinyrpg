(function () {
    window.MugRPG = window.MugRPG || {};
    window.MugRPG.Data = window.MugRPG.Data || {};

    // Resource Configuration
    // 1. Define Image Paths in 'sheets'
    // 2. Define Sprites (Characters/Monsters) in 'sprites'
    // 3. Define Map Tiles in 'tiles'

    // Note: If a resource is not defined or the image is missing, the game falls back to ASCII.

    window.MugRPG.Data.Resources = {
        meta: {
            tileSize: 8, // 8x8 Pixels
            scale: 4,     // Render Scale (Display size = tileSize * scale)
        },

        // [1] Image Paths
        // Add your image files to the project folder (e.g. assets/) and link them here.
        sheets: {
            // 'characters': 'assets/characters.png',
            // 'tiles': 'assets/tiles.png',
            // 'items': 'assets/items.png',
            // 'vfx': 'assets/vfx.png'
        },

        // [2] Sprite Definitions (Entities with direction/animation)
        // Keys match Monster ID (e.g. 'Slime') or Player Class (e.g. 'Warrior')
        /*
            Format:
            'Key': {
                sheet: 'sheet_name_from_above',
                width: 8, height: 8, // Optional overrides
                speed: 500, // Animation speed in ms
                anims: {
                    'idle_down': [0],      // Frame Indices
                    'walk_down': [0, 1],
                    // Left implies Right (mirrored) unless '_right' is defined
                    'idle_left': [2],
                    'walk_left': [2, 3],
                    'idle_up': [4],
                    'walk_up': [4, 5]
                }
            }
        */
        sprites: {
            // Player Classes
            'Player': { sheet: 'characters', anims: { 'idle_down': [0] } }, // Default Fallback
            'Warrior': { sheet: 'characters', anims: { 'idle_down': [0] } },
            'Mage': { sheet: 'characters', anims: { 'idle_down': [1] } },
            'Rogue': { sheet: 'characters', anims: { 'idle_down': [2] } },
            'Cleric': { sheet: 'characters', anims: { 'idle_down': [3] } },

            // Monsters
            'Rabbit': { sheet: 'characters', anims: { 'idle_down': [0] } },
            'Slime': { sheet: 'characters', anims: { 'idle_down': [0] } },
            'KingSlime': { sheet: 'characters', width: 16, height: 16, anims: { 'idle_down': [0] } }, // Example larger boss
            'GiantRat': { sheet: 'characters', anims: { 'idle_down': [0] } },
            'GiantRatKing': { sheet: 'characters', anims: { 'idle_down': [0] } },
            'Goblin': { sheet: 'characters', anims: { 'idle_down': [0] } },
            'GoblinArcher': { sheet: 'characters', anims: { 'idle_down': [0] } },
            'Wolf': { sheet: 'characters', anims: { 'idle_down': [0] } },
            'Orc': { sheet: 'characters', anims: { 'idle_down': [0] } },
            'Skeleton': { sheet: 'characters', anims: { 'idle_down': [0] } },
            'Troll': { sheet: 'characters', width: 16, height: 16, anims: { 'idle_down': [0] } },
            'Spider': { sheet: 'characters', anims: { 'idle_down': [0] } },
            'Bear': { sheet: 'characters', anims: { 'idle_down': [0] } },
            'Scarecrow': { sheet: 'characters', anims: { 'idle_down': [0] } }, // For Test Mode
            'IceWolf': { sheet: 'characters', anims: { 'idle_down': [0] } },
            'Yeti': { sheet: 'characters', anims: { 'idle_down': [0] } },
            'SandWorm': { sheet: 'characters', anims: { 'idle_down': [0] } },
            'Scorpion': { sheet: 'characters', anims: { 'idle_down': [0] } },
            'FireElemental': { sheet: 'characters', anims: { 'idle_down': [0] } },
            'Ent': { sheet: 'characters', anims: { 'idle_down': [0] } },

            // Projectiles / Special
            'projectile': { sheet: 'vfx', anims: { 'idle': [0] } },
        },

        // [3] Map Tile Definitions (Static or Simple Animation)
        // Keys match 'type' in MapTileData.js or BiomeData.js
        /*
            Format:
            'grass': { sheet: 'tiles', index: 0 },
            'water': { sheet: 'tiles', anim: [1, 2], speed: 800 } 
        */
        tiles: {
            // Basic Terrain
            'grass': { sheet: 'tiles', index: 0 },
            'dirt': { sheet: 'tiles', index: 0 },
            'sand': { sheet: 'tiles', index: 0 },
            'snow': { sheet: 'tiles', index: 0 },
            'water': { sheet: 'tiles', index: 0 },
            'deep_water': { sheet: 'tiles', index: 0 },
            'swamp': { sheet: 'tiles', index: 0 },
            'wasteland': { sheet: 'tiles', index: 0 },
            'road': { sheet: 'tiles', index: 0 },
            'stone': { sheet: 'tiles', index: 0 },
            'rocky_floor': { sheet: 'tiles', index: 0 },
            'moss': { sheet: 'tiles', index: 0 },
            'web_floor': { sheet: 'tiles', index: 0 },
            'lava_rock': { sheet: 'tiles', index: 0 },

            // Walls / Obstacles
            'wall': { sheet: 'tiles', index: 0 },
            'house_wall': { sheet: 'tiles', index: 0 },
            'fort_wall': { sheet: 'tiles', index: 0 },
            'dirt_wall': { sheet: 'tiles', index: 0 },
            'stone_wall': { sheet: 'tiles', index: 0 }, // Generic check
            'mountain': { sheet: 'tiles', index: 0 },
            'mountain_high': { sheet: 'tiles', index: 0 },
            'rock': { sheet: 'tiles', index: 0 },
            'volcanic_rock': { sheet: 'tiles', index: 0 },
            'sandstone': { sheet: 'tiles', index: 0 },
            'ice': { sheet: 'tiles', index: 0 },
            'tree_dead': { sheet: 'tiles', index: 0 },
            'ancient_tree': { sheet: 'tiles', index: 0 },
            'forest': { sheet: 'tiles', index: 0 },
            'jungle': { sheet: 'tiles', index: 0 },
            'tombstone': { sheet: 'tiles', index: 0 },
            'web_wall': { sheet: 'tiles', index: 0 },

            // Features
            'chest': { sheet: 'tiles', index: 0 },
            'bonfire': { sheet: 'tiles', index: 0 },
            'gate': { sheet: 'tiles', index: 0 },
            'entrance': { sheet: 'tiles', index: 0 }, // Stairs Down / Cave Entrance
            'stairs_up': { sheet: 'tiles', index: 0 },
            'dungeon_entrance': { sheet: 'tiles', index: 0 },

            // Town
            'town_floor': { sheet: 'tiles', index: 0 },

            // Dungeon Generic
            'dungeon_floor': { sheet: 'tiles', index: 0 },
            'dungeon_wall': { sheet: 'tiles', index: 0 },
            'dungeon_ground': { sheet: 'tiles', index: 0 }
        }
    };

    // Alias for 'sprites' to be accessed as 'tiles' in GameScene if needed,
    // but GameScene uses getSpriteDef for both. 
    // We merge them for the renderer's convenience or just keep separate.
    // The renderer checks 'sprites' first in getSpriteDef.
    // Actually, GameScene.getSpriteDef checks 'sprites' specifically.
    // We should allow 'tiles' lookup in getSpriteDef or add a getTileDef.

    // Extending getSpriteDef logic in Resource.js (optional helper) or just keep simple.
    // Current GameScene implementation only looks at 'sprites'.
    // We need to update GameScene to also look at 'tiles' for tile objects!

})();
