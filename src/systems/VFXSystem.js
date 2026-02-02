(function () {
    class AnimatedEffect {
        constructor(type, startX, startY, direction, config) {
            this.type = type;
            this.x = startX;
            this.y = startY;
            this.dir = direction; // {x, y}
            this.currentFrame = 0;
            this.isFinished = false;
            this.msPerFrame = config.msPerFrame || 50; // Speed of animation
            this.accumulatedTime = 0;

            // Sequences or Custom Update Logic
            // We can define 'sequences' in the System or here.
        }

        update(dt) {
            this.accumulatedTime += dt;
            if (this.accumulatedTime >= this.msPerFrame) {
                const frames = Math.floor(this.accumulatedTime / this.msPerFrame);
                this.accumulatedTime -= frames * this.msPerFrame;
                this.currentFrame += frames;
            }
        }
    }

    class VFXSystem {
        constructor() {
            this.effects = [];
        }

        playEffect(type, x, y, direction) {
            // Direction might include facing {x, y}
            // Add default direction safety
            const safeDir = direction || { x: 0, y: 1 };

            // Configuration for each type
            let config = { msPerFrame: 50 };
            if (type === 'slash') config.msPerFrame = 60; // Slightly slower to see it
            if (type === 'explosion') config.msPerFrame = 80;
            if (type === 'cone') config.msPerFrame = 80;
            if (type === 'trail') config.msPerFrame = 50;

            // console.log(`Playing Effect: ${type} at ${x},${y}`);
            const eff = new AnimatedEffect(type, x, y, safeDir, config);
            this.effects.push(eff);
        }

        addEffect(x, y, color, duration) {
            const eff = new AnimatedEffect('trail', x, y, { x: 0, y: 1 }, { msPerFrame: duration / 4 });
            eff.color = color;
            this.effects.push(eff);
        }

        // Deprecated simple render
        // render(ctx, viewport, cellSize) { ... }

        // New: Pre-calc map for tile-based rendering
        update(dt) {
            try {
                this.effects.forEach(eff => eff.update(dt));

                // Check finish conditions
                this.effects.forEach(eff => {
                    let maxFrames = 0;
                    switch (eff.type) {
                        case 'slash': maxFrames = 4; break;
                        case 'explosion': maxFrames = 6; break;
                        case 'cone': maxFrames = 8; break;
                        case 'simple': maxFrames = 1; break; // or time based?
                        case 'trail': maxFrames = 4; break;
                        case 'whirlwind': maxFrames = 4; break;
                        case 'meteor': maxFrames = 6; break;
                        case 'thunder': maxFrames = 5; break;
                    }
                    if (eff.currentFrame >= maxFrames) {
                        eff.isFinished = true;
                    }
                });

                this.effects = this.effects.filter(eff => !eff.isFinished);

                this.compileFrameMap();
            } catch (e) {
                console.error("VFX Update Error:", e);
                // Clear effects to recover
                this.effects = [];
            }
        }

        compileFrameMap() {
            this.activeEffectsMap = new Map(); // Key: "x,y", Value: color

            this.effects.forEach(eff => {
                const dataPoints = this.getRenderData(eff);
                dataPoints.forEach(p => {
                    this.activeEffectsMap.set(`${p.x},${p.y}`, p.color);
                });
            });
        }

        getColorAt(x, y) {
            if (!this.activeEffectsMap) return null;
            return this.activeEffectsMap.get(`${x},${y}`);
        }

        getRenderData(eff) {
            // Returns array of {x, y, color}
            const frame = eff.currentFrame;
            const data = [];

            if (eff.type === 'simple') {
                data.push({ x: eff.x, y: eff.y, color: eff.color });
                return data;
            }

            if (eff.type === 'trail') {
                // Alpha fade based on frame
                // Start a bit transparent (0.6) and fade to 0
                const alpha = Math.max(0, (1 - (frame / 4)) * 0.6);

                let base = eff.color || '200, 200, 200';
                if (!base.startsWith('rgb') && !base.startsWith('#')) {
                    // "255, 165, 0" format -> wrap in rgba
                    data.push({ x: eff.x, y: eff.y, color: `rgba(${base}, ${alpha})` });
                } else {
                    // Fallback for full strings (no fade unless parsed)
                    data.push({ x: eff.x, y: eff.y, color: base });
                }
                return data;
            }

            if (eff.type === 'slash') {
                const f = this.getRelative(eff.x, eff.y, eff.dir, 1, 0);
                const fl = this.getRelative(eff.x, eff.y, eff.dir, 1, -1);
                const fr = this.getRelative(eff.x, eff.y, eff.dir, 1, 1);

                if (frame === 0) {
                    data.push({ x: fl.x, y: fl.y, color: 'rgba(200, 200, 200, 0.5)' });
                } else if (frame === 1) {
                    data.push({ x: fl.x, y: fl.y, color: 'rgba(255, 255, 255, 0.9)' });
                    data.push({ x: f.x, y: f.y, color: 'rgba(200, 200, 200, 0.5)' });
                } else if (frame === 2) {
                    data.push({ x: f.x, y: f.y, color: 'rgba(220, 20, 60, 0.9)' });
                    data.push({ x: fr.x, y: fr.y, color: 'rgba(255, 255, 255, 0.9)' });
                } else if (frame === 3) {
                    data.push({ x: fr.x, y: fr.y, color: 'rgba(200, 200, 200, 0.3)' });
                }
                return data;
            }

            if (eff.type === 'whirlwind') {
                // Circle around center
                const neighbors = this.getNeighbors(eff.x, eff.y);
                // Rotate coloring?
                // Frame 0-3
                neighbors.forEach((n, i) => {
                    // Simple logic: color all with rotating opacity?
                    // Just flash all blue-ish
                    const offset = (i + frame * 2) % 8;
                    if (offset < 4) data.push({ x: n.x, y: n.y, color: 'rgba(100, 200, 255, 0.8)' });
                });
                return data;
            }

            if (eff.type === 'meteor') {
                // Big 3x3 explosion essentially, maybe start center then expand
                const c = { x: eff.x, y: eff.y };
                if (frame === 0) {
                    data.push({ x: c.x, y: c.y, color: '#f00' }); // Impact
                } else if (frame < 5) {
                    this.getNeighbors(c.x, c.y).forEach(n => data.push({ x: n.x, y: n.y, color: '#f80' }));
                    data.push({ x: c.x, y: c.y, color: '#fff' });
                }
                return data;
            }

            if (eff.type === 'thunder') {
                // Random flashes in area
                for (let dx = -2; dx <= 2; dx++) {
                    for (let dy = -2; dy <= 2; dy++) {
                        if (Math.random() > 0.7) {
                            data.push({ x: eff.x + dx, y: eff.y + dy, color: '#ff0' });
                        }
                    }
                }
                return data;
            }

            if (eff.type === 'explosion') {
                const c = { x: eff.x, y: eff.y };
                if (frame < 2) {
                    data.push({ x: c.x, y: c.y, color: frame === 0 ? '#FFFF00' : '#FFFFFF' });
                } else if (frame < 4) {
                    data.push({ x: c.x, y: c.y, color: '#FFA500' });
                    this.getNeighbors(c.x, c.y).forEach(n => {
                        data.push({ x: n.x, y: n.y, color: 'rgba(255, 0, 0, 0.8)' });
                    });
                } else {
                    const alpha = 1 - ((frame - 4) / 2);
                    this.getNeighbors(c.x, c.y).forEach(n => {
                        data.push({ x: n.x, y: n.y, color: `rgba(139, 0, 0, ${alpha})` });
                    });
                }
                return data;
            }

            if (eff.type === 'cone') {
                const r1 = [this.getRelative(eff.x, eff.y, eff.dir, 1, 0)];
                const r2 = [
                    this.getRelative(eff.x, eff.y, eff.dir, 2, -1),
                    this.getRelative(eff.x, eff.y, eff.dir, 2, 0),
                    this.getRelative(eff.x, eff.y, eff.dir, 2, 1)
                ];
                const r3 = [
                    this.getRelative(eff.x, eff.y, eff.dir, 3, -1),
                    this.getRelative(eff.x, eff.y, eff.dir, 3, 0),
                    this.getRelative(eff.x, eff.y, eff.dir, 3, 1)
                ];

                if (frame < 2) {
                    r1.forEach(p => data.push({ x: p.x, y: p.y, color: 'rgba(255, 0, 0, 0.8)' }));
                } else if (frame < 5) {
                    r1.forEach(p => data.push({ x: p.x, y: p.y, color: 'rgba(255, 69, 0, 0.6)' }));
                    r2.forEach(p => data.push({ x: p.x, y: p.y, color: 'rgba(255, 140, 0, 0.8)' }));
                    r3.forEach(p => data.push({ x: p.x, y: p.y, color: 'rgba(255, 140, 0, 0.8)' }));
                } else {
                    const alpha = 1 - ((frame - 5) / 3);
                    [...r1, ...r2, ...r3].forEach(p => {
                        data.push({ x: p.x, y: p.y, color: `rgba(255, 69, 0, ${alpha})` });
                    });
                }
                return data;
            }

            if (eff.type === 'hit') {
                data.push({ x: eff.x, y: eff.y, color: 'rgba(255, 255, 255, 0.8)' });
            }

            return data;
        }

        getRelative(x, y, dir, forward, side) {
            const safeDir = dir || { x: 0, y: 1 };
            if (typeof safeDir.x !== 'number' || typeof safeDir.y !== 'number') return { x, y };

            const nx = -safeDir.y;
            const ny = safeDir.x;

            return {
                x: x + (safeDir.x * forward) + (nx * side),
                y: y + (safeDir.y * forward) + (ny * side)
            };
        }

        getNeighbors(x, y) {
            const n = [];
            for (let dx = -1; dx <= 1; dx++) {
                for (let dy = -1; dy <= 1; dy++) {
                    if (dx === 0 && dy === 0) continue;
                    n.push({ x: x + dx, y: y + dy });
                }
            }
            return n;
        }
    }

    window.MugRPG.VFXSystem = VFXSystem;
})();
