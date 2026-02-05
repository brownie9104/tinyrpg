(function () {
    class AnimatedEffect {
        constructor(type, startX, startY, direction, config) {
            this.type = type;
            this.x = startX;
            this.y = startY;
            this.dir = direction; // {x, y}
            this.currentFrame = 0;
            this.isFinished = false;
            this.config = config || {}; // Store config
            this.msPerFrame = this.config.msPerFrame || 50;
            this.accumulatedTime = 0;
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

        playEffect(type, x, y, direction, options = {}) {
            const safeDir = direction || { x: 0, y: 1 };
            let config = { msPerFrame: 50, ...options }; // Merge options

            if (type === 'slash') config.msPerFrame = 60;
            if (type === 'explosion') config.msPerFrame = 80;
            if (type === 'cone') config.msPerFrame = 80;
            if (type === 'trail') config.msPerFrame = 50;
            if (type === 'whirlwind') config.msPerFrame = 30; // Very fast spin (8 frames * 30ms = 240ms total)
            if (type === 'ice_burst') config.msPerFrame = 60;
            if (type === 'freeze') config.msPerFrame = 100;

            const eff = new AnimatedEffect(type, x, y, safeDir, config);
            this.effects.push(eff);
        }

        // ... addEffect ...
        addEffect(x, y, color, duration) {
            // ... existing code ...
            const eff = new AnimatedEffect('trail', x, y, { x: 0, y: 1 }, { msPerFrame: duration / 4 });
            eff.color = color;
            this.effects.push(eff);
        }

        // ... update, compileFrameMap, getColorAt ...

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
                        case 'simple': maxFrames = 1; break;
                        case 'trail': maxFrames = 4; break;
                        case 'whirlwind': maxFrames = 8; break;
                        case 'meteor': maxFrames = 6; break;
                        case 'thunder': maxFrames = 5; break;
                        case 'ice_burst': maxFrames = 8; break;
                        case 'freeze': maxFrames = 4; break;
                    }
                    if (eff.currentFrame >= maxFrames) {
                        eff.isFinished = true;
                    }
                });

                this.effects = this.effects.filter(eff => !eff.isFinished);

                this.compileFrameMap();
            } catch (e) {
                console.error("VFX Update Error:", e);
                this.effects = [];
            }
        }

        compileFrameMap() {
            this.activeEffectsMap = new Map();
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
            const frame = eff.currentFrame;
            const data = [];

            if (eff.type === 'simple') {
                data.push({ x: eff.x, y: eff.y, color: eff.color });
                return data;
            }

            if (eff.type === 'trail') {
                // ... existing trail logic ...
                const alpha = Math.max(0, (1 - (frame / 4)) * 0.6);
                let base = eff.color || '200, 200, 200';
                if (!base.startsWith('rgb') && !base.startsWith('#')) {
                    data.push({ x: eff.x, y: eff.y, color: `rgba(${base}, ${alpha})` });
                } else {
                    data.push({ x: eff.x, y: eff.y, color: base });
                }
                return data;
            }

            // ... slash ...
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
                const radius = eff.config.radius || 1;
                const cx = eff.x;
                const cy = eff.y;

                // Sequence of 8 neighbors starting from Top-Left (clockwise or counter-clockwise?)
                // User Diagram: 1(-1,-1) 2(0,-1) 3(1,-1) -> Right -> Bottom -> Left
                // This is Clockwise starting from Top-Left.

                // Let's define the perimeter sequence explicitly for Radius 1 (most common)
                // 1: -1,-1
                // 2:  0,-1
                // 3:  1,-1
                // 4:  1, 0
                // 5:  1, 1
                // 6:  0, 1
                // 7: -1, 1
                // 8: -1, 0

                const sequence = [
                    { dx: -1, dy: -1 }, { dx: 0, dy: -1 }, { dx: 1, dy: -1 },
                    { dx: 1, dy: 0 }, { dx: 1, dy: 1 }, { dx: 0, dy: 1 },
                    { dx: -1, dy: 1 }, { dx: -1, dy: 0 }
                ];

                // Render Logic
                // To look "spinning", we highlight the current frame's index, and maybe trails.
                // Frame 0 -> Index 0
                // Frame 1 -> Index 1 ...

                // Better: Render a "Head" (Bright) and "Tail" (Fading)
                const currentIdx = frame % 8;

                // Head
                const head = sequence[currentIdx];
                if (head) {
                    data.push({ x: cx + head.dx, y: cx + head.dy, color: 'rgba(200, 240, 255, 1.0)' });
                    // Since cx/cy might be separate, use cy for y. Fixed below.
                    data[data.length - 1].y = cy + head.dy;
                }

                // Trail (Previous 2-3 frames)
                for (let i = 1; i <= 3; i++) {
                    let prevIdx = currentIdx - i;
                    if (prevIdx < 0) prevIdx += 8;
                    const prev = sequence[prevIdx];
                    const alpha = 0.8 - (i * 0.2); // 0.6, 0.4, 0.2
                    data.push({ x: cx + prev.dx, y: cy + prev.dy, color: `rgba(100, 200, 255, ${alpha})` });
                }

                return data;
            }

            // ... other types (meteor, thunder, explosion, cone, hit) follow similar structure or remain same ...
            // Simplified return for other types to keep it short if not modifying them, but replacing whole block

            if (eff.type === 'meteor') {
                const c = { x: eff.x, y: eff.y };
                if (frame === 0) {
                    data.push({ x: c.x, y: c.y, color: '#f00' });
                } else if (frame < 5) {
                    this.getNeighbors(c.x, c.y).forEach(n => data.push({ x: n.x, y: n.y, color: '#f80' }));
                    data.push({ x: c.x, y: c.y, color: '#fff' });
                }
                return data;
            }

            if (eff.type === 'thunder') {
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
                // ... cone logic (keep existing) ...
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

            if (eff.type === 'ice_burst') {
                const range = eff.config.range || 2;
                const cx = eff.x;
                const cy = eff.y;
                const frame = eff.currentFrame;

                if (frame < 2) {
                    // 중심 밝은 파란색
                    data.push({ x: cx, y: cy, color: '#aef' });
                    this.getNeighbors(cx, cy, 1).forEach(n => {
                        data.push({ x: n.x, y: n.y, color: 'rgba(100, 200, 255, 0.3)' });
                    });
                } else if (frame < 5) {
                    // 링 1 확산
                    const alpha = 1 - ((frame - 2) / 3);
                    this.getNeighbors(cx, cy, 1).forEach(n => {
                        data.push({ x: n.x, y: n.y, color: `rgba(150, 220, 255, ${alpha})` });
                    });
                    // 얼음 파편 (랜덤 위치)
                    if (Math.random() > 0.5) {
                        const rx = cx + (Math.random() > 0.5 ? 1 : -1);
                        const ry = cy + (Math.random() > 0.5 ? 1 : -1);
                        data.push({ x: rx, y: ry, color: '#fff' });
                    }
                } else {
                    // 링 2 확산
                    const alpha = 1 - ((frame - 5) / 3);
                    this.getNeighbors(cx, cy, 2).forEach(n => {
                        const dist = Math.abs(n.x - cx) + Math.abs(n.y - cy);
                        if (dist > 1) { // 외곽 링만
                            data.push({ x: n.x, y: n.y, color: `rgba(100, 200, 255, ${alpha * 0.6})` });
                        }
                    });
                }
                return data;
            }

            if (eff.type === 'freeze') {
                const frame = eff.currentFrame;

                // 얼음 결정 형성 애니메이션
                if (frame === 0) {
                    // 중심점
                    data.push({ x: eff.x, y: eff.y, color: '#8ef' });
                } else if (frame === 1) {
                    // 십자 형태
                    data.push({ x: eff.x, y: eff.y, color: '#aef' });
                    data.push({ x: eff.x + 1, y: eff.y, color: 'rgba(150, 220, 255, 0.5)' });
                    data.push({ x: eff.x - 1, y: eff.y, color: 'rgba(150, 220, 255, 0.5)' });
                    data.push({ x: eff.x, y: eff.y + 1, color: 'rgba(150, 220, 255, 0.5)' });
                    data.push({ x: eff.x, y: eff.y - 1, color: 'rgba(150, 220, 255, 0.5)' });
                } else {
                    // 페이드 아웃
                    const alpha = 1 - ((frame - 2) / 2);
                    data.push({ x: eff.x, y: eff.y, color: `rgba(170, 230, 255, ${alpha})` });
                }
                return data;
            }

            return data;
        }

        getRelative(x, y, dir, forward, side) {
            // ... existing ...
            const safeDir = dir || { x: 0, y: 1 };
            if (typeof safeDir.x !== 'number' || typeof safeDir.y !== 'number') return { x, y };

            const nx = -safeDir.y;
            const ny = safeDir.x;

            return {
                x: x + (safeDir.x * forward) + (nx * side),
                y: y + (safeDir.y * forward) + (ny * side)
            };
        }

        getNeighbors(x, y, radius = 1) {
            const n = [];
            for (let dx = -radius; dx <= radius; dx++) {
                for (let dy = -radius; dy <= radius; dy++) {
                    if (dx === 0 && dy === 0) continue;
                    // Circle check? Or Square?
                    // Whirlwind usually circle.
                    // Simple dist check
                    if (Math.abs(dx) + Math.abs(dy) <= radius * 1.5) { // Approximate circle/diamond
                        n.push({ x: x + dx, y: y + dy });
                    }
                }
            }
            return n;
        }
    }

    window.MugRPG.VFXSystem = VFXSystem;
})();
