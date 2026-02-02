(function () {
    class GameMap {
        constructor(width, height, seed) {
            this.width = width;
            this.height = height;
            // Seeded RNG
            if (seed !== undefined && seed !== null) {
                this.seed = seed;
            } else {
                this.seed = Math.floor(Math.random() * 1000000);
            }
            ROT.RNG.setSeed(this.seed);
            console.log(`[GameMap] Generating Map with Seed: ${this.seed}`);

            // Optimization: Use 1D Array for tiles instead of Object with string keys
            this.tiles = new Array(width * height).fill(null);
            // Optimization: Spatial Grid for fast Monster Lookup
            this.monsterGrid = new Array(width * height).fill(null);

            this.monsters = [];
            this.npcs = []; // NPC list
            this.townCenter = { x: 0, y: 0 }; // Store town location
            this.generatedBiomes = []; // Store list of {id, name, x, y, level}
            this.generate();
        }

        generate() {
            // Shim Math.random to ensure ROT.Noise.Simplex uses our Seeded RNG
            const originalRandom = Math.random;
            Math.random = () => ROT.RNG.getUniform();

            try {
                // Dual Noise for Biomes
                const elevNoise = new ROT.Noise.Simplex(); // Elevation
                const moistNoise = new ROT.Noise.Simplex(); // Moisture
                const scale = 0.05;

                for (let x = 0; x < this.width; x++) {
                    for (let y = 0; y < this.height; y++) {
                        const e = elevNoise.get(x * scale, y * scale);
                        const m = moistNoise.get(x * scale + 500, y * scale + 500); // Offset 
                        let tile = null;

                        // Elevation Based
                        if (e < -0.4) {
                            tile = { ...window.MugRPG.Data.MapTiles.deep_water };
                        } else if (e < -0.2) {
                            tile = { ...window.MugRPG.Data.MapTiles.water };
                        } else if (e < -0.05) {
                            // Coast / Sand
                            tile = { ...window.MugRPG.Data.MapTiles.sand };
                        } else if (e > 0.8) {
                            tile = { ...window.MugRPG.Data.MapTiles.mountain_high };
                        } else if (e > 0.5) {
                            tile = { ...window.MugRPG.Data.MapTiles.mountain };
                        } else {
                            // Land Mass - Determine by Moisture
                            if (m < -0.4) {
                                tile = { ...window.MugRPG.Data.MapTiles.desert };
                            } else if (m < -0.1) {
                                tile = { ...window.MugRPG.Data.MapTiles.wasteland };
                            } else if (m < 0.2) {
                                tile = { ...window.MugRPG.Data.MapTiles.grass };
                            } else if (m < 0.5) {
                                tile = { ...window.MugRPG.Data.MapTiles.forest };
                            } else {
                                tile = { ...window.MugRPG.Data.MapTiles.jungle };
                            }
                        }
                        this.setTile(x, y, tile);
                    }
                }

                // Post-Processing
                this.generateTown();
                this.generateBiomes(); // New modular biome generation
                this.generateDungeonEntrance();
                this.spawnMonsters();
            } finally {
                // Restore Math.random
                Math.random = originalRandom;
            }
        }


        generateBiomes() {
            this.generatedBiomes = [];
            const biomes = Object.values(window.MugRPG.Data.Biomes || {});

            // Sort by recommended level to place easier ones closer
            biomes.sort((a, b) => (a.recommendedLevel || 0) - (b.recommendedLevel || 0));

            // Flood fill from town to identify "Mainland"
            // Optimization: Do this ONCE after town is placed.
            const mainland = this.findMainland();

            biomes.forEach(biome => {
                const config = biome.placement;
                if (!config) return;

                let placedCount = 0;
                let attempts = 0;
                const targetCount = config.count || 1;
                const level = biome.recommendedLevel || 1;

                // Distance Bands based on Level
                // Map Width ~80-100? Let's check constructor call or assume. 
                // Constructor gets width. 
                // Low Level (1-5): Near Town (15-40 dist)
                // Mid Level (5-10): Mid (40-80)
                // High Level (10+): Far (80+)
                // Adjusted for map scale (if 200x200, these work. If smaller, scale down).
                // Let's assume proportional to width.
                const mapMax = Math.max(this.width, this.height);
                let minDist = 15;
                let maxDist = mapMax;

                if (level <= 5) {
                    maxDist = mapMax * 0.3;
                } else if (level <= 12) {
                    minDist = mapMax * 0.3;
                    maxDist = mapMax * 0.6;
                } else {
                    minDist = mapMax * 0.6;
                }

                while (placedCount < targetCount && attempts < 1000) {
                    attempts++;
                    const loc = this.findBiomeLocation(config.terrain, 10, minDist, maxDist, mainland);

                    if (loc) {
                        this.applyBiome(loc.x, loc.y, biome);
                        this.generatedBiomes.push({
                            id: biome.id,
                            name: biome.name,
                            x: loc.x,
                            y: loc.y,
                            level: level
                        });
                        placedCount++;
                    } else {
                        // Relax constraints on failure
                        minDist *= 0.8;
                        maxDist *= 1.2;
                    }
                }

                if (placedCount === 0) {
                    console.warn(`Failed to place biome: ${biome.name}`);
                }
            });
        }

        findMainland() {
            // BFS from Town Center to find all reachable tiles
            const visited = new Set();
            const queue = [{ x: this.townCenter.x, y: this.townCenter.y }];
            const mainlandParams = new Set(); // store "x,y" strings

            visited.add(`${this.townCenter.x},${this.townCenter.y}`);
            mainlandParams.add(`${this.townCenter.x},${this.townCenter.y}`);

            let head = 0;
            while (head < queue.length) {
                const curr = queue[head++];
                const neighbors = [
                    { x: curr.x + 1, y: curr.y }, { x: curr.x - 1, y: curr.y },
                    { x: curr.x, y: curr.y + 1 }, { x: curr.x, y: curr.y - 1 }
                ];

                for (let n of neighbors) {
                    const key = `${n.x},${n.y}`;
                    if (!visited.has(key)) {
                        visited.add(key);
                        if (this.isValid(n.x, n.y)) {
                            const tile = this.tiles[n.y * this.width + n.x];
                            if (tile && !tile.blocked) {
                                mainlandParams.add(key);
                                queue.push(n);
                            }
                        }
                    }
                }
            }
            return mainlandParams;
        }

        findBiomeLocation(terrainType, padding, minDist, maxDist, mainland) {
            const cx = this.townCenter.x;
            const cy = this.townCenter.y;

            // Random sampling
            for (let k = 0; k < 100; k++) {
                const x = Math.floor(Math.random() * (this.width - padding * 2)) + padding;
                const y = Math.floor(Math.random() * (this.height - padding * 2)) + padding;

                // Dist Check
                const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
                if (dist < minDist || dist > maxDist) continue;

                // Separation Check from other generated biomes
                let tooClose = false;
                for (let b of this.generatedBiomes) {
                    const bDist = Math.sqrt((x - b.x) ** 2 + (y - b.y) ** 2);
                    if (bDist < 15) { // 15 Tiles Separation
                        tooClose = true;
                        break;
                    }
                }
                if (tooClose) continue;

                // Terrain & Mainland Check
                const tile = this.getTile(x, y);
                // "water" terrain might not be on mainland (blocked), but for "SlimeSwamp" we want it accessible.
                // Wait, if terrain is "water", it is blocked.
                // If the biome placement requires "water", we might need to place it ON the coast or convert water.
                // SlimeSwamp says "terrain: water".
                // If we want it reachable, maybe checking neighbor is mainland?
                // For now, simpler:

                let validTerrain = false;
                if (terrainType === 'water') {
                    // For water biomes, we want a water tile that is ADJACENT to mainland
                    if (tile && (tile.type === 'water' || tile.type === 'deep_water')) {
                        // Check neighbors for mainland
                        const neighbors = [{ x: x + 1, y: y }, { x: x - 1, y: y }, { x: x, y: y + 1 }, { x: x, y: y - 1 }];
                        if (neighbors.some(n => mainland.has(`${n.x},${n.y}`))) {
                            validTerrain = true;
                        }
                    }
                } else {
                    // Land biomes must be ON mainland
                    if (tile && tile.biome === terrainType && mainland.has(`${x},${y}`)) {
                        validTerrain = true;
                    }
                }

                if (validTerrain) {
                    return { x, y };
                }
            }
            return null; // Failed to find spot
        }

        applyBiome(cx, cy, biomeData) {
            console.log(`Generating ${biomeData.name} at ${cx}, ${cy}`);

            if (biomeData.type === 'dungeon_entrance') {
                // Place Entrance Tile
                if (biomeData.entranceTile) {
                    // Add biomeId to tile for interaction lookup
                    const tile = { ...biomeData.entranceTile, biomeId: biomeData.id };
                    this.setTile(cx, cy, tile);
                }
                return;
            }

            // Field Area Generation (Goblin Camp, Wolf Rock)
            const radius = biomeData.placement.radius || 5;
            const tiles = biomeData.tiles || {};

            for (let x = cx - radius; x <= cx + radius; x++) {
                for (let y = cy - radius; y <= cy + radius; y++) {
                    if (!this.isValid(x, y)) continue;

                    const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
                    if (dist <= radius) {
                        // Apply Floor
                        if (tiles.floor) {
                            // Randomize slightly for organic look?
                            this.setTile(x, y, { ...tiles.floor });
                        }

                        // Apply Walls/Obstacles (random scattering or ring?)
                        // Simple logic: if edge, maybe wall? Or random chance inside?

                        // Goblin Camp: Huts in center?
                        // Wolf Rock: Rocks scattered?

                        // Use basic noise or random for features
                        if (tiles.wall && Math.random() < 0.2) {
                            this.setTile(x, y, { ...tiles.wall });
                        }
                    }
                }
            }

            // Structures (Simple Box for now if defined, e.g. defined in code? 
            // Better: Data driven features is hard with just JSON. 
            // Let's use simple logic: Place "Features" (Bonfire, Chest)

            if (biomeData.features) {
                biomeData.features.forEach(feature => {
                    // Check if Chest or Bonfire is in Tiles Data
                    if (feature === 'chest') {
                        // Place chest near center
                        const base = window.MugRPG.Data.MapTiles.chest;
                        this.setTile(cx, cy, {
                            ...base,
                            biome: biomeData.id,
                            loot: biomeData.dungeonConfig ? biomeData.dungeonConfig.loot : ['potion', 'gold']
                        });
                    } else if (feature === 'bonfire') {
                        const base = window.MugRPG.Data.MapTiles.bonfire;
                        this.setTile(cx + 1, cy, { ...base, biome: biomeData.id });
                    }
                });
            }

            // Spawn Monsters
            if (biomeData.monsters) {
                const count = 5 + Math.floor(Math.random() * 5); // 5-10 monsters
                const multiplier = (biomeData.monsterProps && biomeData.monsterProps.respawnMultiplier) ? biomeData.monsterProps.respawnMultiplier : 1;

                for (let i = 0; i < count; i++) {
                    const mx = cx + Math.floor(Math.random() * (radius * 2)) - radius;
                    const my = cy + Math.floor(Math.random() * (radius * 2)) - radius;
                    if (this.isPassable(mx, my)) {
                        const mData = this.pickMonster(biomeData.monsters);
                        if (mData) {
                            const monsterDef = window.MugRPG.Data.Monsters[mData.id];
                            if (monsterDef) {
                                const m = new window.MugRPG.Monster(mx, my, mData.id);
                                m.respawnTime = (monsterDef.respawnTime || 5000) * multiplier;
                                this.addMonster(m);
                            }
                        }
                    }
                }
            }
        }

        pickMonster(list) {
            const r = Math.random();
            let sum = 0;
            for (let m of list) {
                sum += m.chance || 1;
                if (r <= sum) return m;
            }
            return list[0];
        }

        generateTown() {
            // Find a suitable flat area for the town (Grassland)
            let cx = Math.floor(this.width / 2);
            let cy = Math.floor(this.height / 2);

            // Search for a grass area with PADDING to avoid edge spawning
            const padding = 20;

            for (let i = 0; i < 100; i++) {
                const t = this.getTile(cx, cy);
                if (t && (t.biome === 'plains' || t.biome === 'grass')) break;

                cx = padding + Math.floor(Math.random() * (this.width - (padding * 2)));
                cy = padding + Math.floor(Math.random() * (this.height - (padding * 2)));
            }

            this.townCenter = { x: cx, y: cy };
            const townRadius = 8;

            for (let x = cx - townRadius; x <= cx + townRadius; x++) {
                for (let y = cy - townRadius; y <= cy + townRadius; y++) {
                    if (x < 0 || x >= this.width || y < 0 || y >= this.height) continue;

                    const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);

                    if (dist < townRadius) {
                        // Town Floor
                        this.setTile(x, y, { ...window.MugRPG.Data.MapTiles.town_floor });

                        // Walls (Boundary)
                        if (dist > townRadius - 2) {
                            // Gates
                            if ((Math.abs(x - cx) < 2 || Math.abs(y - cy) < 2)) {
                                this.setTile(x, y, { ...window.MugRPG.Data.MapTiles.gate });
                            } else {
                                this.setTile(x, y, { ...window.MugRPG.Data.MapTiles.wall });
                            }
                        }

                        // House Structures
                        if (x > cx - 5 && x < cx - 2 && y > cy - 5 && y < cy - 2) {
                            this.setTile(x, y, { ...window.MugRPG.Data.MapTiles.house_wall });
                        }
                    }
                }
            }

            // Ensure Gates are passable by creating "Roads" outward
            const dirs = [
                { dx: 0, dy: -1 }, // North
                { dx: 0, dy: 1 },  // South
                { dx: -1, dy: 0 }, // West
                { dx: 1, dy: 0 }   // East
            ];

            dirs.forEach(dir => {
                let startX = cx + dir.dx * (townRadius - 1);
                let startY = cy + dir.dy * (townRadius - 1);

                for (let i = 0; i < 8; i++) {
                    const tx = startX + dir.dx * i;
                    const ty = startY + dir.dy * i;
                    if (this.isValid(tx, ty)) {
                        this.setTile(tx, ty, { ...window.MugRPG.Data.MapTiles.road });
                    }
                }
            });

            // Spawn NPCs from Data
            const npcData = window.MugRPG.Data && window.MugRPG.Data.NPCs ? window.MugRPG.Data.NPCs : [];

            npcData.forEach(def => {
                const x = cx + def.offset.x;
                const y = cy + def.offset.y;

                // Ensure spot is valid (basic check)
                // if (this.isPassable(x, y)) // Might be blocked by building, assume offset is safe for now

                this.npcs.push(new window.MugRPG.NPC(x, y, def.name, def.type, def.dialogs, def.config));
            });
        }

        generateDungeonEntrance() {
            let x, y;
            const edge = Math.random() > 0.5 ? 'width' : 'height';
            if (edge === 'width') {
                x = Math.random() > 0.5 ? this.width - 5 : 5;
                y = Math.floor(Math.random() * this.height);
            } else {
                x = Math.floor(Math.random() * this.width);
                y = Math.random() > 0.5 ? this.height - 5 : 5;
            }

            const range = 2;
            for (let dx = -range; dx <= range; dx++) {
                for (let dy = -range; dy <= range; dy++) {
                    const nx = x + dx;
                    const ny = y + dy;
                    if (this.isValid(nx, ny)) {
                        this.setTile(nx, ny, { ...window.MugRPG.Data.MapTiles.dungeon_ground });
                    }
                }
            }

            this.setTile(x, y, { ...window.MugRPG.Data.MapTiles.entrance });
        }

        generateDungeon(biomeId) {
            // Reset Arrays
            this.tiles.fill(null);
            this.monsterGrid.fill(null);
            this.monsters = [];
            this.npcs = [];

            let width = this.width;
            let height = this.height;
            let config = null;

            // Load Config if biomeId provided
            if (biomeId) {
                let biome = window.MugRPG.Data.Biomes[biomeId];

                // Fallback: Case-insensitive lookup (for legacy save support)
                if (!biome) {
                    const keys = Object.keys(window.MugRPG.Data.Biomes);
                    const match = keys.find(k => k.toLowerCase() === biomeId.toLowerCase() || (window.MugRPG.Data.Biomes[k].id && window.MugRPG.Data.Biomes[k].id.toLowerCase() === biomeId.toLowerCase()));
                    if (match) biome = window.MugRPG.Data.Biomes[match];
                }

                if (biome && biome.dungeonConfig) {
                    config = biome.dungeonConfig;
                    console.log(`[GameMap] Loaded Dungeon Config for ${biomeId}:`, config);
                    console.log(`[GameMap] Monsters for this dungeon:`, config.monsters);
                } else {
                    console.warn(`[GameMap] Biome config NOT found/valid for ID: ${biomeId}. BiomeObj:`, biome);
                }
            } else {
                console.log("[GameMap] No biomeId provided to generateDungeon.");
            }

            // Digger type
            let digger;
            if (config && config.levelType === 'cave') {
                // Cellular or specialized digger? ROT.js has Cellular.
                // Let's use Cellular for Caves
                digger = new ROT.Map.Cellular(width, height);
                digger.randomize(0.5);
                digger.create();
                digger.create(); // Smooth
                digger.create();
                digger.connect(null, 1); // Ensure connectivity
            } else {
                digger = new ROT.Map.Digger(width, height);
            }

            const floorTile = config && config.tiles ? config.tiles.floor : { ...window.MugRPG.Data.MapTiles.dungeon_floor };
            const wallTile = config && config.tiles ? config.tiles.wall : { ...window.MugRPG.Data.MapTiles.dungeon_wall };

            // Map generation callback
            const Callback = (x, y, value) => {
                if (config && config.levelType === 'cave') {
                    // Cellular: 1 is wall, 0 is floor
                    if (value === 1) this.setTile(x, y, wallTile);
                    else this.setTile(x, y, floorTile);
                } else {
                    // Digger: 1 is wall, 0 is floor? Wait.
                    // ROT.Digger: 0 is empty? No. 
                    // Digger create callback(x, y, value): value=1 for wall, 0 for empty space?
                    // Actually Digger: 1 is Blocked/Wall?? 
                    // Wait, Digger usually carves rooms. 
                    // Let's check docs or standard usage. 
                    // Standard Digger usage: value is 1 for WALL-able space?
                    // Usually: value=1 => Wall, value=0 => Floor/Room/Corridor
                    // But let's verify my previous code.
                    // Previous: if (value) setTile(wall) else setTile(floor). 
                    // So yes, 1 = Wall.

                    if (value) this.setTile(x, y, wallTile);
                    else this.setTile(x, y, floorTile); // Floor
                }
            };

            if (config && config.levelType === 'cave') {
                // Cellular needs manual iteration for setting tiles after generations?
                // Or connect() calls callback?
                // connect does NOT call callback.
                // We need to iterate map data from cellular.
                // ROT Cellular usage involves reading its internal array?
                // Or calling create(callback)?
                // Default Cellular create(callback) logic: runs the simulation once step?
                // Actually usage for Cellular:
                // digger.create(callback); 
                // BUT we ran create() multiple times for smoothing manually above.
                // We should pass callback to the FINAL create call or iterate manually.

                // Let's redo:
                digger = new ROT.Map.Cellular(width, height);
                digger.randomize(0.5);
                for (let i = 0; i < 4; i++) digger.create(); // Smooth 4 times
                digger.connect(this.Callback, 1); // Connect might not work well on cellular without callback.

                // Simplification for Cave: Just use Digger if unsure about Cellular usage in this context without docs.
                // Or use specific "cave" behavior if Digger supports it? No.
                // Let's stick to Digger for reliability unless I'm sure.
                // OR use a Digger but with "dug" percentage high?

                // Actually, let's just use Digger for "RabbitHole" too but maybe small rooms?
                // Reverting to Digger to ensure it works, but changing tiles.
                // User said "Like a Dungeon map", so rooms are acceptable, just Rabbit Hole themed.
                digger = new ROT.Map.Digger(width, height, { roomWidth: [3, 6], roomHeight: [3, 6], dugPercentage: 0.4 });
                digger.create(Callback);
            } else {
                digger = new ROT.Map.Digger(width, height);
                digger.create(Callback);
            }

            // Find Start Point
            let startX = 10, startY = 10;
            // Digger has rooms
            if (digger.getRooms) {
                const rooms = digger.getRooms();
                if (rooms.length > 0) {
                    const centers = rooms[0].getCenter();
                    startX = centers[0];
                    startY = centers[1];
                }
            } else {
                // Random safe spot
                const pt = this.getRandomFloorPosition();
                startX = pt.x;
                startY = pt.y;
            }

            this.setTile(startX, startY, { ...window.MugRPG.Data.MapTiles.stairs_up });

            // Spawn Monsters based on config
            const monstersList = config && config.monsters ? config.monsters : [{ id: 'Goblin' }];
            const multiplier = (config && config.monsterProps && config.monsterProps.respawnMultiplier) ? config.monsterProps.respawnMultiplier : 1;

            // If rooms exist, populate rooms
            let rooms = digger.getRooms ? digger.getRooms() : [];

            if (rooms.length > 0) {
                for (let i = 1; i < rooms.length; i++) {
                    const room = rooms[i];
                    const numMonsters = Math.floor(Math.random() * 3) + 1;
                    for (let j = 0; j < numMonsters; j++) {
                        const rCenter = room.getCenter();
                        const x = rCenter[0] + Math.floor(Math.random() * 3) - 1;
                        const y = rCenter[1] + Math.floor(Math.random() * 3) - 1;

                        if (this.isPassable(x, y)) {
                            const mData = this.pickMonster(monstersList);
                            if (mData && window.MugRPG.Data.Monsters[mData.id]) {
                                const m = new window.MugRPG.Monster(x, y, mData.id);
                                m.respawnTime = (window.MugRPG.Data.Monsters[mData.id].respawnTime || 5000) * multiplier;
                                this.addMonster(m);
                            }
                        }
                    }
                }
            }

            return { x: startX, y: startY };
        }

        spawnMonsters() {
            const monstersCount = 300; // Increased to 300
            const cx = this.townCenter.x;
            const cy = this.townCenter.y;

            for (let i = 0; i < monstersCount; i++) {
                const x = Math.floor(Math.random() * this.width);
                const y = Math.floor(Math.random() * this.height);
                const tile = this.getTile(x, y);

                if (tile && !tile.blocked && tile.biome !== 'town') {
                    // Check if occupied
                    if (this.getMonsterAt(x, y)) continue;

                    const dist = Math.sqrt(Math.pow(x - cx, 2) + Math.pow(y - cy, 2));
                    let types = [];

                    // Distance-based Spawning Zones (Assuming Scale)
                    if (dist < 25) {
                        // Safe Zone - Very sparse or just passive
                        if (Math.random() < 0.7) continue; // 70% chance to skip spawn in safe zone
                        types = ['Rabbit'];
                    }
                    else if (dist < 60) types = ['Rabbit', 'Slime', 'GiantRat'];
                    else if (dist < 120) types = ['Slime', 'Goblin', 'Wolf'];
                    else if (dist < 200) types = ['Goblin', 'Wolf', 'Spider', 'GoblinArcher'];
                    else types = ['Orc', 'Skeleton', 'Troll', 'GoblinArcher'];

                    const typeName = types[Math.floor(Math.random() * types.length)];
                    if (window.MugRPG.Data && window.MugRPG.Data.Monsters && window.MugRPG.Data.Monsters[typeName]) {
                        const m = new window.MugRPG.Monster(x, y, typeName);
                        m.respawnTime = 5000; // Field: 5 seconds
                        this.addMonster(m);
                    }
                }
            }
        }

        // New Helper Methods for Array Storage
        isValid(x, y) {
            return x >= 0 && x < this.width && y >= 0 && y < this.height;
        }

        getTile(x, y) {
            if (!this.isValid(x, y)) return null;
            return this.tiles[y * this.width + x];
        }

        setTile(x, y, tile) {
            if (this.isValid(x, y)) {
                this.tiles[y * this.width + x] = tile;
            }
        }

        // Spatial Grid Methods
        addMonster(monster) {
            this.monsters.push(monster);
            if (this.isValid(monster.x, monster.y)) {
                this.monsterGrid[monster.y * this.width + monster.x] = monster;
                // Add back reference to map if possible or careful about leaks? 
                // JS GC handles circular if roots are unreachable.
            }
        }

        removeMonster(monster) {
            this.monsters = this.monsters.filter(m => m !== monster);
            this.removeMonsterFromGrid(monster);
        }

        removeMonsterFromGrid(monster) {
            if (this.isValid(monster.x, monster.y)) {
                const idx = monster.y * this.width + monster.x;
                if (this.monsterGrid[idx] === monster) {
                    this.monsterGrid[idx] = null;
                }
            }
        }

        // Update monster position in grid
        updateMonsterPosition(monster, oldX, oldY) {
            if (this.isValid(oldX, oldY)) {
                const oldIdx = oldY * this.width + oldX;
                if (this.monsterGrid[oldIdx] === monster) {
                    this.monsterGrid[oldIdx] = null;
                }
            }
            if (this.isValid(monster.x, monster.y)) {
                this.monsterGrid[monster.y * this.width + monster.x] = monster;
            }
        }

        moveMonster(monster, newX, newY) {
            if (!this.isValid(newX, newY)) return;
            const oldX = monster.x;
            const oldY = monster.y;
            monster.x = newX;
            monster.y = newY;
            this.updateMonsterPosition(monster, oldX, oldY);
        }

        getMonsterAt(x, y) {
            if (!this.isValid(x, y)) return null;
            return this.monsterGrid[y * this.width + x];
        }

        getNPCAt(x, y) {
            return this.npcs.find(n => n.x === x && n.y === y);
        }

        isPassable(x, y) {
            const tile = this.getTile(x, y);
            const mon = this.getMonsterAt(x, y);
            return tile && !tile.blocked && !mon;
        }

        getRandomFloorPosition() {
            if (this.townCenter && this.townCenter.x !== 0) {
                return { x: this.townCenter.x, y: this.townCenter.y };
            }

            for (let i = 0; i < 1000; i++) {
                const x = Math.floor(Math.random() * this.width);
                const y = Math.floor(Math.random() * this.height);
                if (this.isPassable(x, y)) return { x, y };
            }
            return { x: 10, y: 10 };
        }
    }

    window.MugRPG.GameMap = GameMap;
})();
