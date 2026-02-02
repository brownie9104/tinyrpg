(function () {
    // Skills and ClassSkills are now in src/data/SkillData.js
    // window.MugRPG.Data.Skills
    // window.MugRPG.Data.ClassSkills

    class SkillSystem {
        static getSkill(id) {
            const skills = window.MugRPG.Data.Skills || {};
            return skills[id];
        }

        static execute(skillId, source, map, scene) {
            const skill = SkillSystem.getSkill(skillId);
            if (!skill) return false;

            const now = Date.now();
            if (!source.cooldowns) source.cooldowns = {};
            const cd = source.cooldowns[skillId] || 0;
            if (now < cd) return false;

            // Get Stats
            let stats = { atk: 0, cdr: 0, crit: 0 };
            if (source.getDerivedStats) {
                stats = source.getDerivedStats();
            } else {
                // Monster stats
                stats.atk = source.attack;
            }

            // Apply CDR
            const reducedCd = skill.cooldown * (1 - (stats.cdr / 100));
            source.cooldowns[skillId] = now + reducedCd;

            // Calculate Damage
            let finalDamage = Math.floor(stats.atk + skill.damage);

            // Critical Hit
            let isCrit = false;
            if (Math.random() * 100 < stats.crit) {
                isCrit = true;
                finalDamage = Math.floor(finalDamage * 1.5); // 1.5x Crit Dmg
            }

            const { x: dx, y: dy } = source.facing;

            switch (skill.type) {
                case 'melee':
                    if (scene.vfx) scene.vfx.playEffect('slash', source.x, source.y, source.facing);
                    return this.castMelee(source, dx, dy, map, scene, finalDamage, isCrit);
                case 'projectile':
                case 'projectile-explode':
                    return this.castProjectile(source, dx, dy, scene, skill, finalDamage, isCrit);
                case 'area-cone':
                    if (scene.vfx) scene.vfx.playEffect('cone', source.x, source.y, source.facing);
                    return this.castCone(source, dx, dy, map, scene, finalDamage, isCrit);


                case 'area-self': // Whirlwind
                    scene.activeSkills.push({
                        type: 'whirlwind',
                        source: source,
                        duration: 3000,
                        elapsed: 0,
                        tickInterval: 300,
                        tickTimer: 300,
                        damage: skill.damage
                    });
                    scene.log("You start spinning!");
                    return true;

                case 'area-self-large': // Thunder Clap
                    if (scene.vfx) scene.vfx.playEffect('thunder', source.x, source.y);
                    return this.castAreaSelf(source, map, scene, skill.damage, 4); // Radius 4 (Huge)

                case 'projectile-spread': // Multi-Shot
                    return this.castMultiShot(source, dx, dy, scene, skill);

                case 'area-target': // Meteor Strike (Multi-Meteor)
                    scene.activeSkills.push({
                        type: 'meteor_shower',
                        source: source,
                        targetX: source.x + dx * 4,
                        targetY: source.y + dy * 4,
                        duration: 1500,
                        elapsed: 0,
                        tickInterval: 200,
                        tickTimer: 200,
                        damage: skill.damage
                    });
                    scene.log("Meteors fall from the sky!");
                    return true;

                default:
                    return false;
            }
        }

        static onTick(skill, map, scene) {
            if (skill.type === 'whirlwind') {
                const radius = 1;
                if (scene.vfx) scene.vfx.playEffect('whirlwind', skill.source.x, skill.source.y);

                let hitFn = (m) => {
                    const died = m.takeDamage(skill.damage);
                    scene.addFloatingText(m.x, m.y, `${skill.damage}`, '#fff');
                    if (scene.vfx) scene.vfx.playEffect('hit', m.x, m.y);
                    if (died) {
                        scene.onMonsterDeath(m);
                        // Cleanup handled by GameScene loop
                    }
                };

                this.applyAreaDamage(skill.source.x, skill.source.y, radius, map, hitFn);
            }
            else if (skill.type === 'meteor_shower') {
                const radius = 2;
                const ox = Math.floor(Math.random() * (radius * 2 + 1)) - radius;
                const oy = Math.floor(Math.random() * (radius * 2 + 1)) - radius;
                const tx = skill.targetX + ox;
                const ty = skill.targetY + oy;

                if (scene.vfx) scene.vfx.playEffect('meteor', tx, ty);

                setTimeout(() => {
                    this.applyAreaDamage(tx, ty, 1, map, (m) => {
                        const died = m.takeDamage(skill.damage);
                        scene.addFloatingText(m.x, m.y, `${skill.damage}`, '#fff');
                        if (scene.vfx) scene.vfx.playEffect('hit', m.x, m.y);
                        if (died) {
                            scene.onMonsterDeath(m);
                            // Cleanup handled by GameScene loop
                        }
                    });
                }, 200);
            }
        }

        static applyAreaDamage(cx, cy, radius, map, callback) {
            for (let dx = -radius; dx <= radius; dx++) {
                for (let dy = -radius; dy <= radius; dy++) {
                    const tx = cx + dx;
                    const ty = cy + dy;
                    const monster = map.getMonsterAt(tx, ty);
                    if (monster && !monster.isDead) {
                        callback(monster);
                    }
                }
            }
        }

        static castMelee(source, dx, dy, map, scene, damage, isCrit) {
            const offsets = [0, -1, 1];
            let hitAny = false;

            offsets.forEach(side => {
                const nx = -dy * side; // Normal X * side
                const ny = dx * side;  // Normal Y * side

                const targetX = source.x + dx + nx;
                const targetY = source.y + dy + ny;

                if (source.ai) { // Is Monster 
                    const player = scene.player;
                    if (player.x === targetX && player.y === targetY) {
                        player.stats.hp -= damage;
                        scene.addFloatingText(player.x, player.y, `-${damage}`, '#f00');
                        if (scene.vfx) scene.vfx.playEffect('hit', player.x, player.y);
                        scene.log(`${source.name} hits you for ${damage}!`);

                        if (player.stats.hp <= 0) {
                            scene.log("You have been defeated!");
                            player.char = '%';
                            player.color = '#f00';
                        }
                        hitAny = true;
                    }
                } else {
                    // Target Monsters
                    const monster = map.getMonsterAt(targetX, targetY);
                    if (monster && !monster.isDead) {
                        const died = monster.takeDamage(damage);
                        const color = isCrit ? '#ff0' : '#fff'; // Yellow for Crit
                        const text = isCrit ? `${damage}!` : `${damage}`;
                        scene.addFloatingText(monster.x, monster.y, text, color);

                        if (scene.vfx) scene.vfx.playEffect('hit', monster.x, monster.y);

                        if (died) {
                            scene.onMonsterDeath(monster);
                            // Cleanup handled by GameScene loop
                        }
                        hitAny = true;
                    }
                }
            });

            if (!source.ai) {
                if (hitAny) scene.log(isCrit ? `Critical Hit!` : `You hit!`);
                else scene.log("You swing at the air.");
            }
            return true;
        }

        static castProjectile(source, dx, dy, scene, skill, damage, isCrit) {
            const px = source.x + dx;
            const py = source.y + dy;

            const proj = new window.MugRPG.Projectile(px, py, dx, dy);
            proj.damage = damage;
            proj.isCrit = isCrit;
            proj.type = skill.type;
            if (skill.isMonster) proj.isEnemy = true;

            if (skill.name === 'Fireball') {
                proj.char = '*';
                proj.color = '#f80';
            }

            scene.projectiles.push(proj);
            return true;
        }

        static castCone(source, dx, dy, map, scene, damage, isCrit) {
            let offsets = [];
            if (dx === 1) { // Right
                offsets = [{ x: 1, y: 0 }, { x: 2, y: -1 }, { x: 2, y: 0 }, { x: 2, y: 1 }];
            } else if (dx === -1) { // Left
                offsets = [{ x: -1, y: 0 }, { x: -2, y: -1 }, { x: -2, y: 0 }, { x: -2, y: 1 }];
            } else if (dy === 1) { // Down
                offsets = [{ x: 0, y: 1 }, { x: -1, y: 2 }, { x: 0, y: 2 }, { x: 1, y: 2 }];
            } else if (dy === -1) { // Up
                offsets = [{ x: 0, y: -1 }, { x: -1, y: -2 }, { x: 0, y: -2 }, { x: 1, y: -2 }];
            }

            scene.log(isCrit ? `Critical Breath!` : `You breathe fire!`);

            offsets.forEach(offset => {
                const tx = source.x + offset.x;
                const ty = source.y + offset.y;

                const monster = map.getMonsterAt(tx, ty);
                if (monster && !monster.isDead) {
                    const died = monster.takeDamage(damage);
                    const color = isCrit ? '#ff0' : '#fff';
                    const text = isCrit ? `${damage}!` : `${damage}`;
                    scene.addFloatingText(monster.x, monster.y, text, color);
                    if (scene.vfx) scene.vfx.playEffect('hit', monster.x, monster.y);
                    if (died) {
                        scene.onMonsterDeath(monster);
                    }
                }
            });
            return true;
        }

        static castAreaSelf(source, map, scene, damage, radius) {
            this.applyAreaDamage(source.x, source.y, radius, map, (m) => {
                const died = m.takeDamage(damage);
                scene.addFloatingText(m.x, m.y, `${damage}`, '#fff');
                if (scene.vfx) scene.vfx.playEffect('hit', m.x, m.y);
                if (died) {
                    scene.onMonsterDeath(m);
                }
            });
            return true;
        }

        static castMultiShot(source, dx, dy, scene, skill) {
            const dirs = [{ dx, dy }];

            if (dx !== 0 && dy === 0) { // Horizontal
                dirs.push({ dx: dx, dy: -1 });
                dirs.push({ dx: dx, dy: 1 });
            } else if (dx === 0 && dy !== 0) { // Vertical
                dirs.push({ dx: -1, dy: dy });
                dirs.push({ dx: 1, dy: dy });
            }

            dirs.forEach(d => {
                const px = source.x + d.dx;
                const py = source.y + d.dy;
                const proj = new window.MugRPG.Projectile(px, py, d.dx, d.dy);
                proj.damage = skill.damage;
                proj.type = 'projectile';
                proj.color = '#afa';
                scene.projectiles.push(proj);
            });
            scene.log("Volley fire!");
            return true;
        }

        static castMeteor(source, dx, dy, map, scene, skill) {
            const dist = 4;
            const tx = source.x + dx * dist;
            const ty = source.y + dy * dist;

            if (scene.vfx) scene.vfx.playEffect('meteor', tx, ty);

            setTimeout(() => {
                scene.log("Meteor Strike!");
                for (let ox = -1; ox <= 1; ox++) {
                    for (let oy = -1; oy <= 1; oy++) {
                        const mx = tx + ox;
                        const my = ty + oy;
                        const monster = map.getMonsterAt(mx, my);
                        if (monster && !monster.isDead) {
                            const died = monster.takeDamage(skill.damage);
                            scene.addFloatingText(monster.x, monster.y, `${skill.damage}`, '#fff');
                            if (scene.vfx) scene.vfx.playEffect('hit', monster.x, monster.y);
                            if (died) {
                                scene.onMonsterDeath(monster);
                            }
                        }
                    }
                }
            }, 200);
            return true;
        }
    }

    window.MugRPG.SkillSystem = SkillSystem;
    // window.MugRPG.Skills = Skills; // Removed: Data is in MugRPG.Data
    // window.MugRPG.ClassSkills = ClassSkills; // Removed: Data is in MugRPG.Data
})();
