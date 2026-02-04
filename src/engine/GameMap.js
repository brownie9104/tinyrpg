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
                this.generateTowns();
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

                let validTerrain = false;
                if (terrainType === 'water') {
                    // Start with Water tile?
                    if (tile && (tile.type === 'water' || tile.type === 'deep_water')) {
                        // Must be adjacent to mainland to be reachable (or we build a bridge)
                        const neighbors = [{ x: x + 1, y: y }, { x: x - 1, y: y }, { x: x, y: y + 1 }, { x: x, y: y - 1 }];
                        if (neighbors.some(n => mainland.has(`${n.x},${n.y}`))) {
                            validTerrain = true;
                        }
                    }
                } else {
                    // Land biomes: Must be in mainland set (reachable from town)
                    // Relaxed check: If it's in mainland, it's good.
                    // Optionally check terrain preferences (e.g. forest prefers forest)
                    if (mainland.has(`${x},${y}`)) {
                        // If strict terrain requested:
                        if (terrainType && terrainType !== 'any') {
                            if (tile.type === terrainType || tile.biome === terrainType) {
                                validTerrain = true;
                            }
                        } else {
                            validTerrain = true;
                        }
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
                    const tile = { ...biomeData.entranceTile, biomeId: biomeData.id };
                    this.setTile(cx, cy, tile);

                    // Accessibility: If we placed on water (e.g. Ice Cave entrance on frozen lake?), build bridge if needed
                    // Actually 'water' placement logic ensures adjacency. 
                    // Let's force a "Bridge" or "Land" under the entrance just in case, 
                    // merging with mainland neighbor.
                    const t = this.getTile(cx, cy);
                    // Check neighbors for mainland to build bridge
                    const neighbors = [{ x: cx + 1, y: cy }, { x: cx - 1, y: cy }, { x: cx, y: cy + 1 }, { x: cx, y: cy - 1 }];
                    const mainlandParams = this.findMainland(); // Re-calc? Expensive. 
                    // Better: We checked adjacency in findBiomeLocation.

                    // Simple: Ensure the tile itself is walkable if it's an entrance?
                    // Entrance tiles usually have onEnter logic.
                    // But if it was 'water', make sure we visualy connect it.
                    // Let's just create a bridge to the nearest non-blocked tile.

                    this.buildBridgeToLand(cx, cy);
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

            // Spawn Boss (Field)
            if (biomeData.boss) {
                // Try to spawn boss near center but safe
                let placedBoss = false;
                for (let k = 0; k < 50; k++) {
                    const mx = cx + Math.floor(Math.random() * 4) - 2; // Near center
                    const my = cy + Math.floor(Math.random() * 4) - 2;
                    if (this.isPassable(mx, my)) {
                        const bossDef = window.MugRPG.Data.Monsters[biomeData.boss.id];
                        if (bossDef) {
                            console.log(`[GameMap] Spawning Boss: ${bossDef.name} at ${mx}, ${my}`);
                            const m = new window.MugRPG.Monster(mx, my, biomeData.boss.id);
                            m.respawnTime = bossDef.respawnTime || 60000;
                            this.addMonster(m);
                            placedBoss = true;
                            break;
                        }
                    }
                }
                if (!placedBoss) console.warn("Failed to place Boss in Field");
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

        buildBridgeToLand(x, y) {
            // Check if we are already next to walkable land?
            // Simple bridge builder: Find nearest non-blocked tile and draw line.
            // Since we ensured adjacency in placement, just check immediate neighbors.
            const neighbors = [{ x: x + 1, y: y }, { x: x - 1, y: y }, { x: x, y: y + 1 }, { x: x, y: y - 1 }];
            let landNeighbor = null;

            for (let n of neighbors) {
                if (this.isValid(n.x, n.y)) {
                    const t = this.getTile(n.x, n.y);
                    if (t && !t.blocked && t.type !== 'water' && t.type !== 'deep_water') {
                        landNeighbor = n;
                        break;
                    }
                }
            }

            // If no immediate land neighbor (rare if placement valid), maybe search?
            // If valid adjacency, maybe just ensure the entrance tile itself is not 'water' visually underneath?
            // If entrance tile has transparency it might look like water.
            // But MapTiles.entrance is usually a portal/cave.

            // If strictly water around (shouldn't happen), we'd need a bridge.
            // For now, assume nothing needed if adjacent.
            // But if we placed in water, the player cannot 'step' onto the entrance if the entrance tile inherits "blocked" from water?
            // setTile OVERWRITES. So if entrance tile is not blocked, it's fine.
            // Just ensure entrance tile isn't blocked.

            const ent = this.getTile(x, y);
            if (ent) ent.blocked = false; // Force accessible
        }

        generateTowns() {
            this.towns = {}; // Store town data by ID: { x, y, radius, data }

            const townList = Object.values(window.MugRPG.Data.Towns || {});
            // Sort by min distance to place center outwards
            townList.sort((a, b) => a.minDistFromCenter - b.minDistFromCenter);

            const mapCenterX = Math.floor(this.width / 2);
            const mapCenterY = Math.floor(this.height / 2);

            townList.forEach(townData => {
                let placed = false;
                let attempts = 0;

                // Allow some flexibility
                let minDist = townData.minDistFromCenter;
                let maxDist = townData.maxDistFromCenter;

                while (!placed && attempts < 100) {
                    attempts++;
                    // Random point in annulus
                    const angle = Math.random() * Math.PI * 2;
                    const r = minDist + Math.random() * (maxDist - minDist);

                    let tx = Math.floor(mapCenterX + Math.cos(angle) * r);
                    let ty = Math.floor(mapCenterY + Math.sin(angle) * r);

                    // Clamp to map
                    const padding = 20;
                    tx = Math.max(padding, Math.min(this.width - padding, tx));
                    ty = Math.max(padding, Math.min(this.height - padding, ty));

                    // Check biome requirement if strict?
                    // For now, just check collision with other towns
                    let overlap = false;
                    for (let tid in this.towns) {
                        const other = this.towns[tid];
                        const d = Math.sqrt((tx - other.x) ** 2 + (ty - other.y) ** 2);
                        if (d < (townData.radius + other.radius + 10)) {
                            overlap = true;
                            break;
                        }
                    }

                    if (!overlap) {
                        this.buildTown(tx, ty, townData);
                        this.towns[townData.id] = {
                            id: townData.id,
                            x: tx,
                            y: ty,
                            radius: townData.radius,
                            name: townData.name,
                            requiredLevel: townData.requiredLevel // Store requiredLevel
                        };

                        // If this is the starting town (minDist 0), set as main townCenter for reference
                        if (townData.minDistFromCenter === 0) {
                            this.townCenter = { x: tx, y: ty };
                        }
                        placed = true;
                    }
                }

                if (!placed) {
                    console.warn(`Failed to place town: ${townData.name}`);
                }
            });
        }

        buildTown(cx, cy, townData) {
            const radius = townData.radius;
            console.log(`Building Town: ${townData.name} at ${cx}, ${cy}`);

            for (let x = cx - radius; x <= cx + radius; x++) {
                for (let y = cy - radius; y <= cy + radius; y++) {
                    if (!this.isValid(x, y)) continue;

                    const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);

                    if (dist < radius) {
                        // Town Floor
                        this.setTile(x, y, { ...window.MugRPG.Data.MapTiles.town_floor, biome: 'town' });

                        // Walls (Boundary)
                        if (dist > radius - 2) {
                            // Gates (North, South, East, West)
                            const isGate = (Math.abs(x - cx) < 2 || Math.abs(y - cy) < 2);
                            if (isGate) {
                                this.setTile(x, y, { ...window.MugRPG.Data.MapTiles.gate, biome: 'town' });
                            } else {
                                this.setTile(x, y, { ...window.MugRPG.Data.MapTiles.wall, biome: 'town' });
                            }
                        }

                        // Simple structures (House blocks)
                        // Don't build over center or roads
                        if (dist < radius - 2 && dist > 2) {
                            if (Math.abs(x - cx) > 1 && Math.abs(y - cy) > 1 && Math.random() < 0.2) {
                                this.setTile(x, y, { ...window.MugRPG.Data.MapTiles.house_wall, biome: 'town' });
                            }
                        }
                    }
                }
            }

            // Roads outward
            const dirs = [{ dx: 0, dy: -1 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }, { dx: 1, dy: 0 }];
            dirs.forEach(dir => {
                let startX = cx + dir.dx * (radius - 1);
                let startY = cy + dir.dy * (radius - 1);
                for (let i = 0; i < 8; i++) {
                    const tx = startX + dir.dx * i;
                    const ty = startY + dir.dy * i;
                    if (this.isValid(tx, ty)) {
                        this.setTile(tx, ty, { ...window.MugRPG.Data.MapTiles.road, biome: 'town' });
                    }
                }
            });

            // Spawn NPCs
            if (townData.npcs) {
                townData.npcs.forEach(npcRef => {
                    const nx = cx + (npcRef.x || 0);
                    const ny = cy + (npcRef.y || 0);

                    // Look up NPC Def
                    // Wait, logic in previous code was: look up definition from NPCData by ID?
                    // Previous code used `window.MugRPG.Data.NPCs` which was an ARRAY of definitions with offset.
                    // New TownData has simple refs { id: 'Elder', x: 0, y: -2 }
                    // We need to find the NPC definition.
                    // Assume NPCData is an Object or Array?
                    // Let's check NPCData.js content. Assuming it's an Array or Object.
                    // Actually, if I look at previous `GameMap.js` read: `window.MugRPG.Data.NPCs` was iterated.
                    // I need to change NPCData structure or finding logic.
                    // Let's assume NPCData is an array for now, I'll fix lookup.

                    const npcDef = window.MugRPG.Data.NPCs.find(n => n.id === npcRef.id || n.type === npcRef.id);
                    // Fallback to searching by type/name if ID not explicit in Def

                    if (npcDef) {
                        this.npcs.push(new window.MugRPG.NPC(npcDef.id, nx, ny, npcDef.name, npcDef.type, npcDef.dialogs, npcDef.config));
                    } else {
                        // Create generic if not found?
                        // console.warn(`NPC definition not found for ${npcRef.id}`);
                    }
                });
            }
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
                } else {
                    console.warn(`[GameMap] Biome config NOT found/valid for ID: ${biomeId}. BiomeObj:`, biome);
                }
            } else {
                console.log("[GameMap] No biomeId provided to generateDungeon.");
            }

            // Use Config or Default (Cave)
            const mapType = config ? (config.levelType || "cave") : "cave";
            width = config ? (config.width || 40) : 40;
            height = config ? (config.height || 40) : 40;
            this.width = width;
            this.height = height;
            // Resize arrays if dimension changed
            if (this.tiles.length !== width * height) {
                this.tiles = new Array(width * height).fill(null);
                this.monsterGrid = new Array(width * height).fill(null);
            } else {
                this.tiles.fill(null);
                this.monsterGrid.fill(null);
            }

            const floorTile = config && config.tiles ? config.tiles.floor : { ...window.MugRPG.Data.MapTiles.dungeon_floor };
            const wallTile = config && config.tiles ? config.tiles.wall : { ...window.MugRPG.Data.MapTiles.dungeon_wall };

            const Callback = (x, y, value) => {
                if (value) this.setTile(x, y, wallTile);
                else this.setTile(x, y, floorTile);
            };

            const digger = new ROT.Map.Digger(width, height, {
                roomWidth: [3, 8],
                roomHeight: [3, 8],
                dugPercentage: 0.4
            });
            digger.create(Callback);

            // Find Start Point
            let startX = 10, startY = 10;
            const rooms = digger.getRooms();
            if (rooms.length > 0) {
                const centers = rooms[0].getCenter(); // Start at first room
                startX = centers[0];
                startY = centers[1];
            } else {
                // Random safe spot if no rooms (rare)
                const pt = this.getRandomFloorPosition();
                startX = pt.x;
                startY = pt.y;
            }

            // this.setEntrance(width, height); // Removed undefined method call
            // The previous logic for setEntrance was "find random spot".
            // Here we want the player to spawn at startX, startY.

            // Place Exit (Stairs Up/Down/Portal)
            // Let's place it in the LAST room
            if (rooms.length > 0) {
                const lastRoom = rooms[rooms.length - 1];
                const centers = lastRoom.getCenter();
                this.setTile(centers[0], centers[1], { ...window.MugRPG.Data.MapTiles.stairs_up });
            }

            // Spawn Monsters (Dungeon)
            if (config && config.monsters) {
                const area = width * height;
                const count = Math.floor(area / 50); // Density
                const multiplier = (config.monsterProps && config.monsterProps.respawnMultiplier) ? config.monsterProps.respawnMultiplier : 1;

                // Distribute in rooms (skipping first room)
                if (rooms.length > 1) {
                    for (let i = 1; i < rooms.length; i++) {
                        const r = rooms[i];
                        const mCount = 1 + Math.floor(Math.random() * 3);
                        for (let k = 0; k < mCount; k++) {
                            const rx = r.getLeft() + Math.floor(Math.random() * (r.getRight() - r.getLeft()));
                            const ry = r.getTop() + Math.floor(Math.random() * (r.getBottom() - r.getTop()));
                            if (this.isPassable(rx, ry)) {
                                const mData = this.pickMonster(config.monsters);
                                if (mData) {
                                    const monsterDef = window.MugRPG.Data.Monsters[mData.id];
                                    if (monsterDef) {
                                        const m = new window.MugRPG.Monster(rx, ry, mData.id);
                                        m.respawnTime = (monsterDef.respawnTime || 10000) * multiplier;
                                        this.addMonster(m);
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // Spawn Boss (Dungeon) - In Last Room
            if (config && config.boss) {
                if (rooms.length > 0) {
                    const lastRoom = rooms[rooms.length - 1];
                    // Try to find empty spot in last room
                    let placed = false;
                    for (let k = 0; k < 20; k++) {
                        const rx = lastRoom.getLeft() + Math.floor(Math.random() * (lastRoom.getRight() - lastRoom.getLeft()));
                        const ry = lastRoom.getTop() + Math.floor(Math.random() * (lastRoom.getBottom() - lastRoom.getTop()));
                        if (this.isPassable(rx, ry)) {
                            const bossDef = window.MugRPG.Data.Monsters[config.boss.id];
                            if (bossDef) {
                                console.log(`[GameMap] Spawning Dungeon Boss: ${bossDef.name}`);
                                const m = new window.MugRPG.Monster(rx, ry, config.boss.id);
                                m.respawnTime = bossDef.respawnTime || 60000;
                                this.addMonster(m);
                                placed = true;
                                break;
                            }
                        }
                    }
                    if (!placed) console.warn("Could not place Dungeon Boss in Last Room");
                }
            }

            // Loot
            if (config && config.loot) {
                const lootCount = 3 + Math.floor(Math.random() * 3);
                for (let i = 0; i < lootCount; i++) {
                    let placed = false;
                    // Random room
                    if (rooms.length > 0) {
                        const r = rooms[Math.floor(Math.random() * rooms.length)];
                        const rx = r.getLeft() + Math.floor(Math.random() * (r.getRight() - r.getLeft()));
                        const ry = r.getTop() + Math.floor(Math.random() * (r.getBottom() - r.getTop()));
                        if (this.isPassable(rx, ry)) {
                            const base = window.MugRPG.Data.MapTiles.chest;
                            this.setTile(rx, ry, { ...base, loot: config.loot });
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

                    // Check safe zone around ANY town
                    let safe = false;
                    for (let tid in this.towns) {
                        const t = this.towns[tid];
                        const d = Math.sqrt((x - t.x) ** 2 + (y - t.y) ** 2);
                        if (d < t.radius + 5) {
                            safe = true;
                            break;
                        }
                    }
                    if (safe) continue;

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
