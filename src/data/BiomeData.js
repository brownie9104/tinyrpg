(function () {
    window.MugRPG = window.MugRPG || {};
    window.MugRPG.Data = window.MugRPG.Data || {};

    window.MugRPG.Data.Biomes = {
        SlimeSwamp: {
            id: "SlimeSwamp",
            name: "슬라임 늪지대",
            type: "field_area",
            recommendedLevel: 2,
            tiles: {
                floor: { type: 'swamp', char: '~', color: '#262', blocked: false, biome: 'slime_swamp' },
                wall: { type: 'tree_dead', char: 'T', color: '#453', blocked: true, blocksSight: true, biome: 'slime_swamp' }
            },
            monsters: [
                { id: "Slime", chance: 0.9 },
                { id: "Slime", chance: 0.1 } // Placeholder for maybe a King Slime later?
            ],
            monsterProps: { respawnMultiplier: 1.5 },
            boss: { id: "KingSlime", count: 1 }, // Guarantees 1 Boss Spawn
            features: ["chest"],
            placement: { terrain: "water", count: 1, radius: 6 }
        },
        RatNest: {
            id: "RatNest",
            name: "쥐 둥지",
            type: "dungeon_entrance",
            recommendedLevel: 3,
            entranceTile: { type: 'dungeon_entrance', char: 'O', color: '#654', blocked: false, biome: 'wasteland', isEntrance: true, biomeId: 'RatNest' },
            placement: { terrain: "wasteland", count: 1 },
            dungeonConfig: {
                width: 40, height: 40,
                levelType: "cave",
                tiles: {
                    floor: { type: 'dirt', char: '.', color: '#543', blocked: false, biome: 'rat_nest' },
                    wall: { type: 'dirt_wall', char: '#', color: '#321', blocked: true, blocksSight: true, biome: 'rat_nest' }
                },
                monsters: [{ id: "GiantRat", chance: 1.0 }],
                monsterProps: { respawnMultiplier: 2 },
                boss: { id: "GiantRatKing", count: 1 },
                loot: ["potion", "gold", "sword_wood", "shield", "shoes_cloth"]
            }
        },
        GoblinCamp: {
            id: "GoblinCamp",
            name: "고블린 야영지",
            type: "field_area",
            recommendedLevel: 5,
            tiles: {
                floor: { type: 'wasteland', char: ',', color: '#986', blocked: false, biome: 'wasteland' },
                wall: { type: 'house_wall', char: '#', color: '#a86', blocked: true, blocksSight: true, biome: 'goblin_camp' }
            },
            monsters: [
                { id: "Goblin", chance: 0.7 },
                { id: "GoblinArcher", chance: 0.3 }
            ],
            monsterProps: { respawnMultiplier: 3 },
            features: ["bonfire", "chest"],
            placement: { terrain: "wasteland", count: 1, radius: 7 }
        },
        Graveyard: {
            id: "Graveyard",
            name: "묘지",
            type: "field_area",
            recommendedLevel: 8,
            tiles: {
                floor: { type: 'dirt', char: '.', color: '#444', blocked: false, biome: 'graveyard' },
                wall: { type: 'tombstone', char: '+', color: '#bbb', blocked: true, blocksSight: false, biome: 'graveyard' }
            },
            monsters: [
                { id: "Skeleton", chance: 1.0 }
            ],
            monsterProps: { respawnMultiplier: 2 },
            features: ["chest"],
            placement: { terrain: "plains", count: 1, radius: 6 }
        },
        RabbitHole: {
            id: "RabbitHole",
            name: "토끼 굴",
            type: "dungeon_entrance",
            recommendedLevel: 1,
            entranceTile: { type: 'dungeon_entrance', char: 'O', color: '#a85', blocked: false, biome: 'plains', isEntrance: true, biomeId: 'RabbitHole' },
            placement: { terrain: "plains", count: 1 },
            dungeonConfig: {
                width: 40, height: 40,
                levelType: "cave",
                tiles: {
                    floor: { type: 'dirt', char: '.', color: '#853', blocked: false, biome: 'rabbit_hole' },
                    wall: { type: 'dirt_wall', char: '#', color: '#642', blocked: true, blocksSight: true, biome: 'rabbit_hole' }
                },
                monsters: [{ id: "Rabbit", chance: 1.0 }],
                monsterProps: { respawnMultiplier: 2 },
                loot: ["potion", "gold", "meat_rabbit"]
            }
        },
        SpiderNest: {
            id: "SpiderNest",
            name: "거미 둥지",
            type: "dungeon_entrance",
            recommendedLevel: 10,
            entranceTile: { type: 'dungeon_entrance', char: 'O', color: '#222', blocked: false, biome: 'forest', isEntrance: true, biomeId: 'SpiderNest' },
            placement: { terrain: "forest", count: 1 },
            dungeonConfig: {
                width: 40, height: 40,
                levelType: "cave",
                tiles: {
                    floor: { type: 'web_floor', char: '.', color: '#333', blocked: false, biome: 'spider_nest' },
                    wall: { type: 'web_wall', char: '#', color: '#555', blocked: true, blocksSight: true, biome: 'spider_nest' }
                },
                monsters: [{ id: "Spider", chance: 1.0 }],
                monsterProps: { respawnMultiplier: 2 },
                loot: ["potion", "ether", "gold", "gloves_leather"]
            }
        },
        WolfRock: {
            id: "WolfRock",
            name: "늑대 바위",
            type: "field_area",
            recommendedLevel: 12,
            tiles: {
                floor: { type: 'rocky_floor', char: '.', color: '#777', blocked: false, biome: 'wolf_rock' },
                wall: { type: 'rock', char: '^', color: '#555', blocked: true, biome: 'wolf_rock' }
            },
            monsters: [
                { id: "Wolf", chance: 1.0 }
            ],
            monsterProps: { respawnMultiplier: 3 },
            features: ["chest"],
            placement: { terrain: "mountain", count: 1, radius: 5 }
        },
        OrcStronghold: {
            id: "OrcStronghold",
            name: "오크 요새",
            type: "field_area",
            recommendedLevel: 15,
            tiles: {
                floor: { type: 'stone', char: '.', color: '#888', blocked: false, biome: 'orc_stronghold' },
                wall: { type: 'fort_wall', char: '#', color: '#444', blocked: true, blocksSight: true, biome: 'orc_stronghold' }
            },
            monsters: [
                { id: "Orc", chance: 1.0 }
            ],
            monsterProps: { respawnMultiplier: 3 },
            features: ["bonfire", "chest", "chest"],
            placement: { terrain: "wasteland", count: 1, radius: 8 }
        },
        TrollCave: {
            id: "TrollCave",
            name: "트롤 동굴",
            type: "dungeon_entrance",
            recommendedLevel: 20,
            entranceTile: { type: 'dungeon_entrance', char: 'O', color: '#050', blocked: false, biome: 'mountain', isEntrance: true, biomeId: 'TrollCave' },
            placement: { terrain: "mountain", count: 1 },
            dungeonConfig: {
                width: 50, height: 50,
                levelType: "cave",
                tiles: {
                    floor: { type: 'stone', char: '.', color: '#444', blocked: false, biome: 'troll_cave' },
                    wall: { type: 'rock', char: '#', color: '#222', blocked: true, blocksSight: true, biome: 'troll_cave' }
                },
                monsters: [{ id: "Troll", chance: 1.0 }],
                monsterProps: { respawnMultiplier: 3 },
                loot: ["potion", "ether", "gold", "ring_mana", "armor_iron"]
            }
        },
        SnowField: {
            id: "SnowField",
            name: "설원",
            type: "field_area",
            recommendedLevel: 25,
            tiles: {
                floor: { type: 'snow', char: '.', color: '#fff', blocked: false, biome: 'snow_field' },
                wall: { type: 'ice', char: '#', color: '#aaf', blocked: true, blocksSight: true, biome: 'snow_field' }
            },
            monsters: [
                { id: "IceWolf", chance: 0.8 },
                { id: "Yeti", chance: 0.2 }
            ],
            monsterProps: { respawnMultiplier: 2 },
            features: ["chest"],
            placement: { terrain: "snow", count: 2, radius: 10 }
        },
        Desert: {
            id: "Desert",
            name: "사막",
            type: "field_area",
            recommendedLevel: 18,
            tiles: {
                floor: { type: 'sand', char: '.', color: '#eb0', blocked: false, biome: 'desert' },
                wall: { type: 'sandstone', char: '#', color: '#c90', blocked: true, blocksSight: true, biome: 'desert' }
            },
            monsters: [
                { id: "SandWorm", chance: 0.5 },
                { id: "Scorpion", chance: 0.5 }
            ],
            monsterProps: { respawnMultiplier: 2 },
            features: ["chest"],
            placement: { terrain: "sand", count: 3, radius: 10 }
        },
        Volcano: {
            id: "Volcano",
            name: "화산 지대",
            type: "dungeon_entrance",
            recommendedLevel: 40,
            entranceTile: { type: 'dungeon_entrance', char: 'O', color: '#f50', blocked: false, biome: 'mountain', isEntrance: true, biomeId: 'Volcano' },
            placement: { terrain: "mountain", count: 1 },
            dungeonConfig: {
                width: 50, height: 50,
                levelType: "cave",
                tiles: {
                    floor: { type: 'lava_rock', char: '.', color: '#311', blocked: false, biome: 'volcano' },
                    wall: { type: 'volcanic_rock', char: '#', color: '#522', blocked: true, blocksSight: true, biome: 'volcano' }
                },
                monsters: [{ id: "FireElemental", chance: 1.0 }],
                monsterProps: { respawnMultiplier: 3 },
                loot: ["potion", "ether", "gold", "sword_mithril", "armor_mithril"]
            }
        },
        DeepForest: {
            id: "DeepForest",
            name: "깊은 숲",
            type: "field_area",
            recommendedLevel: 30,
            tiles: {
                floor: { type: 'moss', char: '.', color: '#040', blocked: false, biome: 'deep_forest' },
                wall: { type: 'ancient_tree', char: 'T', color: '#030', blocked: true, blocksSight: true, biome: 'deep_forest' }
            },
            monsters: [
                { id: "Ent", chance: 0.6 },
                { id: "Bear", chance: 0.4 }
            ],
            monsterProps: { respawnMultiplier: 2 },
            features: ["chest"],
            placement: { terrain: "forest", count: 2, radius: 8 }
        }
    };
})();
