(function () {
    class GameMap {
        constructor(width, height) {
            this.width = width;
            this.height = height;
            // Optimization: Use 1D Array for tiles instead of Object with string keys
            this.tiles = new Array(width * height).fill(null);
            // Optimization: Spatial Grid for fast Monster Lookup
            this.monsterGrid = new Array(width * height).fill(null);

            this.monsters = [];
            this.npcs = []; // NPC list
            this.townCenter = { x: 0, y: 0 }; // Store town location
            this.generate();
        }

        generate() {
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
                        tile = { type: 'deep_water', char: '~', color: '#005', blocked: true, biome: 'water' };
                    } else if (e < -0.2) {
                        tile = { type: 'water', char: '~', color: '#0077be', blocked: true, biome: 'water' };
                    } else if (e < -0.05) {
                        // Coast / Sand
                        tile = { type: 'sand', char: '.', color: '#db4', blocked: false, biome: 'coast' };
                    } else if (e > 0.8) {
                        tile = { type: 'mountain_high', char: '^', color: '#eee', blocked: true, biome: 'mountain' };
                    } else if (e > 0.5) {
                        tile = { type: 'mountain', char: '^', color: '#654', blocked: true, biome: 'mountain' };
                    } else {
                        // Land Mass - Determine by Moisture
                        if (m < -0.4) {
                            tile = { type: 'desert', char: '.', color: '#ed9', blocked: false, biome: 'desert' };
                        } else if (m < -0.1) {
                            tile = { type: 'wasteland', char: ',', color: '#986', blocked: false, biome: 'wasteland' };
                        } else if (m < 0.2) {
                            tile = { type: 'grass', char: '.', color: '#6a6', blocked: false, biome: 'plains' };
                        } else if (m < 0.5) {
                            tile = { type: 'forest', char: 'T', color: '#080', blocked: false, blocksSight: true, biome: 'forest' };
                        } else {
                            tile = { type: 'jungle', char: '&', color: '#050', blocked: false, blocksSight: true, biome: 'jungle' };
                        }
                    }
                    this.setTile(x, y, tile);
                }
            }

            // Post-Processing
            this.generateTown();
            this.generateDungeonEntrance();
            this.spawnMonsters();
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
                        this.setTile(x, y, { type: 'town_floor', char: '.', color: '#aaa', blocked: false, biome: 'town' });

                        // Walls (Boundary)
                        if (dist > townRadius - 2) {
                            // Gates
                            if ((Math.abs(x - cx) < 2 || Math.abs(y - cy) < 2)) {
                                this.setTile(x, y, { type: 'gate', char: '+', color: '#853', blocked: false, biome: 'town' });
                            } else {
                                this.setTile(x, y, { type: 'wall', char: 'X', color: '#666', blocked: true, blocksSight: true, biome: 'town' });
                            }
                        }

                        // House Structures
                        if (x > cx - 5 && x < cx - 2 && y > cy - 5 && y < cy - 2) {
                            this.setTile(x, y, { type: 'house_wall', char: '#', color: '#a86', blocked: true, blocksSight: true, biome: 'town' });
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
                        this.setTile(tx, ty, { type: 'road', char: '.', color: '#C2B280', blocked: false, biome: 'road' });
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
                        this.setTile(nx, ny, { type: 'dungeon_ground', char: '.', color: '#322', blocked: false, biome: 'dungeon_entrance' });
                    }
                }
            }

            this.setTile(x, y, { type: 'entrance', char: '>', color: '#f0f', blocked: false, biome: 'dungeon_entrance', isEntrance: true });
        }

        generateDungeon() {
            // Reset Arrays
            this.tiles.fill(null);
            this.monsterGrid.fill(null);
            this.monsters = [];
            this.npcs = [];

            const digger = new ROT.Map.Digger(this.width, this.height);
            digger.create((x, y, value) => {
                if (value) {
                    this.setTile(x, y, { type: 'wall', char: '#', color: '#444', blocked: true, blocksSight: true, biome: 'dungeon' });
                } else {
                    this.setTile(x, y, { type: 'floor', char: '.', color: '#222', blocked: false, biome: 'dungeon' });
                }
            });

            const rooms = digger.getRooms();
            const startRoom = rooms[0];
            const center = startRoom.getCenter();
            const startX = center[0];
            const startY = center[1];

            this.setTile(startX, startY, { type: 'stairs_up', char: '<', color: '#fff', blocked: false, biome: 'dungeon', isExit: true });

            for (let i = 1; i < rooms.length; i++) {
                const room = rooms[i];
                const numMonsters = Math.floor(Math.random() * 3) + 1;
                for (let j = 0; j < numMonsters; j++) {
                    const rCenter = room.getCenter();
                    const x = rCenter[0] + Math.floor(Math.random() * 3) - 1;
                    const y = rCenter[1] + Math.floor(Math.random() * 3) - 1;

                    if (this.isPassable(x, y)) {
                        const m = new window.MugRPG.Monster(x, y, window.MugRPG.Data.Monsters['Goblin']);
                        m.respawnTime = 15000; // Dungeon: 15 seconds
                        this.addMonster(m);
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
                        const m = new window.MugRPG.Monster(x, y, window.MugRPG.Data.Monsters[typeName]);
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
