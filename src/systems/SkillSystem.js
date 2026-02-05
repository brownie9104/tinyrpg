(function () {
    // Skills and ClassSkills are now in src/data/SkillData.js
    // window.MugRPG.Data.Skills
    // window.MugRPG.Data.ClassSkills

    class SkillSystem {
        static getSkill(id) {
            const skills = window.MugRPG.Data.Skills || {};
            return skills[id];
        }

        static isValidTarget(source, target) {
            if (!source || !target) return false;
            if (source === target) return false; // Self-harm protection (unless intended, but usually not for damage)
            if (target.isDead) return false;

            // Player & Allies vs Enemies
            if (source.isAlly || source === window.MugRPG.GameScene.player /* fallback if source is player obj */ || source.constructor.name === 'Player') {
                // Valid if target is NOT ally and NOT player
                return !target.isAlly && target.constructor.name !== 'Player';
            }

            // Enemies vs Player & Allies
            // (Assuming source is Enemy Monster)
            if (target.isAlly || target.constructor.name === 'Player') {
                return true;
            }

            return false;
        }

        static execute(skillId, source, map, scene) {
            const skill = SkillSystem.getSkill(skillId);
            if (!skill) return false;

            // Debug Log
            // console.log(`[SkillSystem] Execute ${skill.name} by ${source.name}. Atk: ${source.attack}, Dmg: ${skill.damage}`);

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
                    scene.log("회전하기 시작합니다!");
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
                    scene.log("하늘에서 유성이 떨어집니다!");
                    return true;

                case 'summon':
                    return this.castSummon(source, map, scene, skill);

                case 'revive':
                    return this.castRevive(source, map, scene, skill);

                case 'area-lightning': // New Meteor (Lightning Storm)
                    return this.castLightningStorm(source, map, scene, skill.damage);

                case 'chain-projectile': // Chain Lightning
                    return this.castChainLightning(source, map, scene, skill.damage, 4);

                case 'self-explode-buff':
                    return this.castBloodExplosion(source, map, scene, skill);

                case 'leap-attack':
                    return this.castLeapSlam(source, dx, dy, map, scene, skill.damage);

                case 'buff-hot': // Recovery
                    return this.castRecovery(source, scene, skill);

                case 'area-genesis': // Genesis
                    return this.castGenesis(source, map, scene, skill.damage);

                case 'area-genesis': // Genesis
                    return this.castGenesis(source, map, scene, skill.damage);

                case 'sniper-headshot':
                    return this.castHeadshot(source, dx, dy, map, scene, skill);

                case 'rapid-spread':
                    return this.castRapidFire(source, dx, dy, scene, skill);

                case 'monster-smash':
                    return this.castSmash(source, map, scene, skill);

                case 'dash-attack': // Nansa
                    return this.castDashAttack(source, dx, dy, map, scene, skill);

                case 'area-freeze': // Ice Call
                    return this.castIceCall(source, map, scene, skill);

                default:
                    return false;
            }
        }

        static onTick(skill, map, scene) {
            if (skill.type === 'buff_hot') {
                const healAmount = Math.floor(skill.source.stats.maxHp * skill.scale);
                skill.source.stats.hp += healAmount;
                if (skill.source.stats.hp > skill.source.stats.maxHp) skill.source.stats.hp = skill.source.stats.maxHp;

                scene.addFloatingText(skill.source.x, skill.source.y, `+${healAmount}`, '#0f0');

                // Refresh Visuals
                if (scene.vfx) scene.vfx.addEffect(skill.source.x, skill.source.y, '0, 100, 0', 1000);
                if (skill.source.originalColor && skill.source.color !== '#8f8') skill.source.color = '#8f8'; // Ensure color stays
            }
            else if (skill.type === 'whirlwind') {
                const radius = 1;
                if (scene.vfx) scene.vfx.playEffect('whirlwind', skill.source.x, skill.source.y);

                let hitFn = (m) => {
                    if (!SkillSystem.isValidTarget(skill.source, m)) return;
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
                        if (!SkillSystem.isValidTarget(skill.source, m)) return;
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
                    // Euclidean distance check for circular area
                    if (dx * dx + dy * dy <= radius * radius + 0.5) {
                        const tx = cx + dx;
                        const ty = cy + dy;
                        const monster = map.getMonsterAt(tx, ty);
                        if (monster && !monster.isDead) {
                            callback(monster);
                        }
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

                if (source.ai && !source.isAlly) { // Is Enemy Monster targeting Player 
                    const player = scene.player;
                    if (player.x === targetX && player.y === targetY) {
                        player.stats.hp -= damage;
                        scene.addFloatingText(player.x, player.y, `-${damage}`, '#f00');
                        if (scene.vfx) scene.vfx.playEffect('hit', player.x, player.y);
                        scene.log(`${source.name}에게 ${damage}의 피해를 입었습니다!`);

                        if (player.stats.hp <= 0) {
                            scene.log("패배했습니다!");
                            player.char = '%';
                            player.color = '#f00';
                        }
                        hitAny = true;
                    }
                } else {
                    // Target Monsters
                    const monster = map.getMonsterAt(targetX, targetY);
                    if (SkillSystem.isValidTarget(source, monster)) {
                        const died = monster.takeDamage(damage);
                        const color = isCrit ? '#ff0' : '#fff'; // Yellow for Crit
                        const text = isCrit ? `${damage}!` : `${damage}`;
                        scene.addFloatingText(monster.x, monster.y, text, color);

                        // Apply On-Hit Status (Player Weapon)
                        if (source === scene.player && source.equipment && source.equipment.weapon && source.equipment.weapon.onHitEffect) {
                            const eff = source.equipment.weapon.onHitEffect;
                            if (Math.random() < eff.chance) {
                                monster.applyStatus(eff.type, eff.duration, eff.power);
                            }
                        }

                        // Trigger Equipment Skills (onAttack)
                        if (source === scene.player && source.triggerEquipmentSkill) {
                            source.triggerEquipmentSkill('onAttack', {
                                target: monster,
                                scene: scene,
                                map: map,
                                isCritical: isCrit,
                                damage: damage
                            });
                        }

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
                if (hitAny) scene.log(isCrit ? `치명타!` : `명중!`);
                else scene.log("허공을 갈랐습니다.");
            }
            return true;
        }

        static castProjectile(source, dx, dy, scene, skill, damage, isCrit) {
            const px = source.x + dx;
            const py = source.y + dy;

            const proj = new window.MugRPG.Projectile(px, py, dx, dy, { source: source });
            proj.damage = damage;
            proj.isCrit = isCrit;
            proj.type = skill.type;
            if (skill.isMonster) proj.isEnemy = true;

            if (skill.name === 'Fireball') {
                proj.char = '*';
                proj.color = '#f80';
            }

            // Transfer On-Hit Effect from Weapon
            if (source === scene.player && source.equipment && source.equipment.weapon && source.equipment.weapon.onHitEffect) {
                proj.onHitEffect = source.equipment.weapon.onHitEffect;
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

            scene.log(isCrit ? `치명적인 브레스!` : `불을 뿜습니다!`);

            offsets.forEach(offset => {
                const tx = source.x + offset.x;
                const ty = source.y + offset.y;

                const monster = map.getMonsterAt(tx, ty);
                if (SkillSystem.isValidTarget(source, monster)) {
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
                if (!SkillSystem.isValidTarget(source, m)) return;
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
                const proj = new window.MugRPG.Projectile(px, py, d.dx, d.dy, { source: source });
                proj.damage = skill.damage;
                proj.type = 'projectile';
                proj.color = '#afa';
                scene.projectiles.push(proj);
            });
            scene.log("일제 사격!");
            return true;
        }

        static castMeteor(source, dx, dy, map, scene, skill) {
            const dist = 4;
            const tx = source.x + dx * dist;
            const ty = source.y + dy * dist;

            if (scene.vfx) scene.vfx.playEffect('meteor', tx, ty);

            setTimeout(() => {
                scene.log("메테오 스트라이크!");
                for (let ox = -1; ox <= 1; ox++) {
                    for (let oy = -1; oy <= 1; oy++) {
                        const mx = tx + ox;
                        const my = ty + oy;
                        const monster = map.getMonsterAt(mx, my);
                        if (SkillSystem.isValidTarget(source, monster)) {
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


        static castSummon(source, map, scene, skill) {
            const summonId = skill.summonId || 'Skeleton';
            const monsterData = window.MugRPG.Data.Monsters[summonId];
            if (!monsterData) return false;

            const m = new window.MugRPG.Monster(source.x, source.y, summonId);
            // Fix: Ensure stats are carried over properly even if default constructor missed it (though it shouldn't)
            m.attack = monsterData.attack;
            m.hp = monsterData.hp;
            m.maxHp = monsterData.hp;

            m.isAlly = true;
            m.owner = source;
            m.color = '#aaf'; // Blueish tint for allies

            if (skill.duration) {
                m.lifespan = skill.duration;
                m.summonTime = Date.now();
            }

            // Find open spot
            const offsets = [
                { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 },
                { x: 1, y: 1 }, { x: -1, y: -1 }, { x: 1, y: -1 }, { x: -1, y: 1 }
            ];

            let placed = false;
            for (let o of offsets) {
                if (map.isPassable(source.x + o.x, source.y + o.y)) {
                    m.x = source.x + o.x;
                    m.y = source.y + o.y;
                    placed = true;
                    break;
                }
            }

            if (placed) {
                map.addMonster(m);
                scene.log(`${monsterData.name} 소환됨!`);
                if (scene.vfx) scene.vfx.playEffect('spawn', m.x, m.y);
                return true;
            } else {
                scene.log("소환할 공간이 없습니다.");
                return false;
            }
        }

        static castRevive(source, map, scene, skill) {
            // Revive now summons a copy of the last killed monster
            // Persists as long as duration allows

            const targetType = source.lastKilledMonster;

            if (!targetType) {
                scene.log("부활시킬 시체가 없습니다.");
                return false;
            }

            const monsterData = window.MugRPG.Data.Monsters[targetType];
            if (!monsterData) {
                scene.log("이 생명체는 부활시킬 수 없습니다.");
                return false;
            }

            const m = new window.MugRPG.Monster(source.x, source.y, targetType);

            // Apply Stats
            m.attack = monsterData.attack;
            m.hp = monsterData.hp;
            m.maxHp = monsterData.hp;

            m.isAlly = true;
            m.owner = source;
            m.color = '#88f'; // Undead Blue
            m.name = "Undead " + monsterData.name;
            m.respawnTime = 0;

            if (skill.duration) {
                m.lifespan = skill.duration;
                m.summonTime = Date.now();
            }

            // Find open spot
            const offsets = [
                { x: 0, y: 1 }, { x: 0, y: -1 }, { x: 1, y: 0 }, { x: -1, y: 0 },
                { x: 1, y: 1 }, { x: -1, y: -1 }, { x: 1, y: -1 }, { x: -1, y: 1 }
            ];

            let placed = false;
            for (let o of offsets) {
                if (map.isPassable(source.x + o.x, source.y + o.y)) {
                    m.x = source.x + o.x;
                    m.y = source.y + o.y;
                    placed = true;
                    break;
                }
            }

            if (placed) {
                map.addMonster(m);
                scene.log(`${m.name} 부활함!`);
                if (scene.vfx) scene.vfx.playEffect('spawn', m.x, m.y);
                return true;
            } else {
                scene.log("부활시킬 공간이 없습니다.");
                return false;
            }
        }


        static castLightningStorm(source, map, scene, damage) {
            scene.log("번개가 주변 적들을 강타합니다!");
            let hitCount = 0;
            const range = 6;

            map.monsters.forEach(m => {
                if (!SkillSystem.isValidTarget(source, m)) return;
                const dist = Math.abs(m.x - source.x) + Math.abs(m.y - source.y);
                if (dist <= range) {
                    hitCount++;
                    // Stagger effects slightly
                    setTimeout(() => {
                        if (m.isDead) return;
                        if (scene.vfx) scene.vfx.playEffect('thunder', m.x, m.y);
                        scene.addFloatingText(m.x, m.y, `${damage} `, '#ff0');
                        const died = m.takeDamage(damage);
                        if (died) scene.onMonsterDeath(m);
                    }, Math.random() * 500);
                }
            });
            return hitCount > 0;
        }

        static castChainLightning(source, map, scene, damage, bounces) {
            const findTarget = (origin, exclude = []) => {
                let best = null;
                let minDist = 5; // Range check restricted to 5 tiles
                map.monsters.forEach(m => {
                    if (!SkillSystem.isValidTarget(source, m)) return;
                    if (exclude.includes(m)) return;
                    // Euclidean distance for better circle coverage
                    const d = Math.sqrt(Math.pow(m.x - origin.x, 2) + Math.pow(m.y - origin.y, 2));
                    if (d < minDist) { minDist = d; best = m; }
                });
                return best;
            };

            const initialTarget = findTarget(source);
            if (!initialTarget) return false;

            const fireProjectile = (origin, target, remainingBounces, hitList) => {
                if (!window.MugRPG.Projectile) return; // Safety

                const p = new window.MugRPG.Projectile(
                    origin.x, origin.y, 0, 0,
                    {
                        type: 'chain',
                        target: target,
                        speed: 50, // Fast speed
                        damage: damage,
                        color: '#88f',
                        passWall: true, // Allow passing through walls
                        source: source, // Pass source for chain
                        onHit: (scn, t, proj) => {
                            // Deal Damage
                            const died = t.takeDamage(damage);
                            scn.addFloatingText(t.x, t.y, `${damage} `, '#88f');
                            if (scn.vfx) scn.vfx.playEffect('hit', t.x, t.y); // Spark
                            if (died) scn.onMonsterDeath(t);

                            if (remainingBounces > 0) {
                                const nextTarget = findTarget(t, hitList);
                                if (nextTarget) {
                                    scene.log(`연쇄 번개가 ${nextTarget.name}에게 튀었습니다!`); // Debug Log
                                    hitList.push(nextTarget);
                                    fireProjectile(t, nextTarget, remainingBounces - 1, hitList);
                                } else {
                                    scene.log("주변에 전이될 대상이 없습니다.");
                                }
                            }
                        }
                    }
                );
                scene.projectiles.push(p);
            };

            fireProjectile(source, initialTarget, bounces, [initialTarget]);
            return true;
        }

        static castBloodExplosion(source, map, scene, skill) {
            const cost = Math.floor(source.stats.maxHp * (skill.costHp || 0.15));
            if (source.stats.hp <= cost) {
                scene.log("희생할 체력이 부족합니다!");
                return false;
            }

            // Pay Cost
            source.stats.hp -= cost;
            scene.log("피를 대가로 힘을 얻습니다!");
            scene.addFloatingText(source.x, source.y, `-${cost}`, '#f00');

            // Explosion Damage
            if (scene.vfx) scene.vfx.playEffect('explosion', source.x, source.y);

            // Damage uses MaxHP scaling or flat damage? Skill says 100.
            // Let's add bonus based on cost?
            const dmg = skill.damage + Math.floor(cost * 2);

            // Ring 1: Immediate (Radius 1)
            this.applyAreaDamage(source.x, source.y, 1, map, (m) => {
                if (!SkillSystem.isValidTarget(source, m)) return;
                const died = m.takeDamage(dmg);
                scene.addFloatingText(m.x, m.y, `${dmg}`, '#f00');
                if (scene.vfx) scene.vfx.playEffect('hit', m.x, m.y);
                if (died) scene.onMonsterDeath(m);
            });

            // Ring 2: Delayed (Radius 2, excluding Radius 1)
            setTimeout(() => {
                // Determine Ring 2 Cells
                for (let dx = -2; dx <= 2; dx++) {
                    for (let dy = -2; dy <= 2; dy++) {
                        if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) continue; // Skip inner ring

                        const tx = source.x + dx;
                        const ty = source.y + dy;

                        // Visual for Ring 2
                        if (map.isPassable(tx, ty) || map.getMonsterAt(tx, ty)) {
                            if (scene.vfx) scene.vfx.playEffect('explosion', tx, ty);
                        }

                        const m = map.getMonsterAt(tx, ty);
                        if (m && !m.isDead) {
                            if (!SkillSystem.isValidTarget(source, m)) continue;
                            const died = m.takeDamage(dmg);
                            scene.addFloatingText(m.x, m.y, `${dmg}`, '#f00');
                            if (scene.vfx) scene.vfx.playEffect('hit', m.x, m.y);
                            if (died) scene.onMonsterDeath(m);
                        }
                    }
                }
            }, 300);

            // Apply Buff
            if (!source.tempDamageBonus) source.tempDamageBonus = 0;
            source.tempDamageBonus += 50; // Bonus Atk

            // Register Active Skill for Duration/Cleanup
            scene.activeSkills.push({
                type: 'blood_explosion',
                source: source,
                duration: skill.duration || 8000,
                elapsed: 0,
                onEnd: true, // Flag to call onEnd
                isFinished: false
            });

            scene.log("격분 상태가 되었습니다! (공격력 +50)");
            return true;
        }

        static castLeapSlam(source, dx, dy, map, scene, damage) {
            const range = 8; // Doubled range (was 4)
            let tx = source.x + dx * range;
            let ty = source.y + dy * range;

            // Simple Raycast to check walls? Or just jump over? 
            // "Leap" usually implies jumping over.
            // But we must land on a passable tile.

            if (!map.isPassable(tx, ty)) {
                // Find nearest passable
                // Scan back towards source
                for (let i = range - 1; i >= 1; i--) {
                    tx = source.x + dx * i;
                    ty = source.y + dy * i;
                    if (map.isPassable(tx, ty)) break;
                }
            }

            if (!map.isPassable(tx, ty)) {
                scene.log("그곳으로 도약할 수 없습니다!");
                return false;
            }

            // Process Move
            source.x = tx;
            source.y = ty;
            scene.updateDisplay(); // Force update

            if (scene.vfx) scene.vfx.playEffect('explosion', source.x, source.y); // Use explosion as landing dust

            // Damage
            scene.log("강타!");
            this.applyAreaDamage(source.x, source.y, 1, map, (m) => {
                if (!SkillSystem.isValidTarget(source, m)) return;
                const died = m.takeDamage(damage);
                scene.addFloatingText(m.x, m.y, `${damage}`, '#fff');
                if (scene.vfx) scene.vfx.playEffect('hit', m.x, m.y);
                if (died) scene.onMonsterDeath(m);
            });

            return true;
        }

        static castRecovery(source, scene, skill) {
            // Apply HoT Buff
            scene.activeSkills.push({
                type: 'buff_hot',
                source: source,
                duration: skill.duration || 5000,
                elapsed: 0,
                tickInterval: 1000,
                tickTimer: 1000,
                scale: skill.scale || 0.05
            });

            scene.log("신성한 빛이 당신을 감쌉니다.");
            if (scene.vfx) scene.vfx.playEffect('heal', source.x, source.y); // Assuming 'heal' or fallback
            return true;
        }

        static castGenesis(source, map, scene, damage) {
            const radius = 6;
            scene.log("제네시스!");

            // Visuals - Big Thunder/Light
            if (scene.vfx) {
                scene.vfx.playEffect('thunder', source.x, source.y);
                // Surroundings?
                const offsets = [{ x: 3, y: 3 }, { x: -3, y: -3 }, { x: 3, y: -3 }, { x: -3, y: 3 }];
                offsets.forEach(o => {
                    scene.vfx.playEffect('thunder', source.x + o.x, source.y + o.y);
                });
            }

            this.applyAreaDamage(source.x, source.y, radius, map, (m) => {
                if (!SkillSystem.isValidTarget(source, m)) return;
                const died = m.takeDamage(damage);
                scene.addFloatingText(m.x, m.y, `${damage}`, '#ff0');
                if (scene.vfx) scene.vfx.playEffect('hit', m.x, m.y);
                if (died) scene.onMonsterDeath(m);
            });
            return true;
        }

        static onEnd(skill, map, scene) {
            if (skill.type === 'blood_explosion') {
                if (skill.source.tempDamageBonus) {
                    skill.source.tempDamageBonus -= 50;
                    if (skill.source.tempDamageBonus < 0) skill.source.tempDamageBonus = 0;
                    scene.log("분노가 가라앉습니다.");
                }
            }
        }

        static castSmash(source, map, scene, skill) {
            // Strong Melee Attack with Stun/Knockback?
            const damage = skill.damage || 30;
            scene.log(`${source.name}의 강력한 스매쉬!`);

            // Frontal Cone or just single target?
            // "Smash" usually implies impact. Let's do small area (1 radius)
            this.applyAreaDamage(source.x, source.y, 1, map, (m) => {
                if (!SkillSystem.isValidTarget(source, m)) return;
                const died = m.takeDamage(damage);
                scene.addFloatingText(m.x, m.y, `${damage}`, '#f44');
                if (scene.vfx) scene.vfx.playEffect('hit', m.x, m.y); // Explosion or heavy hit
                if (died) scene.onMonsterDeath(m);
            });
            return true;
        }

        static castSmash(source, map, scene, skill) {
            // Strong Melee Attack with Stun/Knockback?
            const damage = skill.damage || 30;
            scene.log(`${source.name}의 강력한 스매쉬!`);

            // Frontal Cone or just single target?
            // "Smash" usually implies impact. Let's do small area (1 radius)
            this.applyAreaDamage(source.x, source.y, 1, map, (m) => {
                if (!SkillSystem.isValidTarget(source, m)) return;
                const died = m.takeDamage(damage);
                scene.addFloatingText(m.x, m.y, `${damage}`, '#f44');
                if (scene.vfx) scene.vfx.playEffect('hit', m.x, m.y); // Explosion or heavy hit
                if (died) scene.onMonsterDeath(m);
            });
            return true;
        }

        static castHeadshot(source, dx, dy, map, scene, skill) {
            const range = skill.range || 6;
            const maxTargets = skill.targets || 3;
            const targets = [];

            map.monsters.forEach(m => {
                if (!SkillSystem.isValidTarget(source, m)) return;

                const ex = m.x - source.x;
                const ey = m.y - source.y;

                const dist = Math.abs(ex) + Math.abs(ey); // Manhattan
                if (dist > range) return;

                let isFront = false;
                // Roughly 90 degree cone in front
                if (dx !== 0) {
                    isFront = (ex * dx > 0) && (Math.abs(ey) <= Math.abs(ex) * 1.5);
                } else {
                    isFront = (ey * dy > 0) && (Math.abs(ex) <= Math.abs(ey) * 1.5);
                }

                if (isFront) {
                    targets.push({ monster: m, dist: dist });
                }
            });

            targets.sort((a, b) => a.dist - b.dist);
            const selected = targets.slice(0, maxTargets);

            if (selected.length === 0) {
                scene.log("사거리 내에 적이 없습니다.");
                return false;
            }

            scene.log("정밀 사격!");

            selected.forEach((t, i) => {
                const m = t.monster;
                setTimeout(() => {
                    if (m.isDead) return;
                    const p = new window.MugRPG.Projectile(
                        source.x, source.y, 0, 0,
                        {
                            type: 'chain', // Use chain behavior for tracking
                            target: m,
                            speed: 40,
                            damage: skill.damage,
                            color: '#ea4',
                            passWall: true,
                            source: source,
                            isCrit: true,
                            onHit: (scn, target, proj) => {
                                const died = target.takeDamage(skill.damage * 1.5); // Crit multiplier
                                scn.addFloatingText(target.x, target.y, `${Math.floor(skill.damage * 1.5)}!`, '#ff0');
                                if (scn.vfx) scn.vfx.playEffect('hit', target.x, target.y);
                                if (died) scn.onMonsterDeath(target);
                            }
                        }
                    );
                    p.isCrit = true;
                    scene.projectiles.push(p);
                }, i * 150);
            });

            return true;
        }

        static castRapidFire(source, dx, dy, scene, skill) {
            this.castMultiShot(source, dx, dy, scene, skill);
            setTimeout(() => {
                if (source.stats.hp > 0) {
                    // Pass skill damage again
                    this.castMultiShot(source, dx, dy, scene, skill);
                }
            }, 250);
            return true;
        }

        static castSmash(source, map, scene, skill) {
            // Radius 1 Area Attack
            scene.log(`${source.name}의 스매쉬!`);
            this.applyAreaDamage(source.x, source.y, 1, map, (m) => {
                if (!SkillSystem.isValidTarget(source, m)) return;
                const died = m.takeDamage(skill.damage);
                scene.addFloatingText(m.x, m.y, `${skill.damage}`, '#ff0');
                if (scene.vfx) scene.vfx.playEffect('hit', m.x, m.y); // Use slam effect if available
                if (died) scene.onMonsterDeath(m);
            });
            if (scene.vfx) scene.vfx.playEffect('explosion', source.x, source.y);
            return true;
        }

        static castDashAttack(source, dx, dy, map, scene, skill) {
            const distance = skill.distance || 5;
            const range = skill.range || 2; // Radius for area attack
            let steps = 0;

            const dashInterval = setInterval(() => {
                steps++;

                // Move 1 step
                if (source.stats.hp <= 0) {
                    clearInterval(dashInterval);
                    return;
                }

                // Check blocked
                const nextX = source.x + dx;
                const nextY = source.y + dy;

                if (map.isPassable(nextX, nextY) && !map.getMonsterAt(nextX, nextY) && !map.getNPCAt(nextX, nextY)) {
                    source.x = nextX;
                    source.y = nextY;
                    scene.updateDisplay();
                } else {
                    // Blocked, but still attack
                    scene.log("벽에 막혔지만 난사합니다!");
                }

                // Attack Area
                if (scene.vfx) scene.vfx.playEffect('whirlwind', source.x, source.y, null, { radius: range });

                this.applyAreaDamage(source.x, source.y, range, map, (m) => {
                    if (!SkillSystem.isValidTarget(source, m)) return;
                    const died = m.takeDamage(skill.damage);
                    scene.addFloatingText(m.x, m.y, `${skill.damage}`, '#fff');
                    if (scene.vfx) scene.vfx.playEffect('hit', m.x, m.y);
                    if (died) scene.onMonsterDeath(m);
                });

                if (steps >= distance) {
                    clearInterval(dashInterval);
                }

            }, 150); // Fast steps

            scene.log("전방으로 난사하며 돌진합니다!");
            return true;
        }

        static castIceCall(source, map, scene, skill) {
            const range = skill.range || 2;
            const damage = skill.damage || 20;
            const freezeDuration = skill.freezeDuration || 2000;

            // 시각 효과: 얼음 파편 확산
            if (scene.vfx) {
                scene.vfx.playEffect('ice_burst', source.x, source.y, null, {
                    range: range
                });
            }

            // 로그
            scene.log("차가운 기운이 퍼집니다!");

            let hitCount = 0;

            // 범위 내 모든 적 동결
            this.applyAreaDamage(source.x, source.y, range, map, (m) => {
                if (!SkillSystem.isValidTarget(source, m)) return;

                // 피해
                const died = m.takeDamage(damage);
                scene.addFloatingText(m.x, m.y, `${damage}`, '#8ef'); // 하늘색

                // 동결 상태 적용
                if (!died && m.applyStatus) {
                    m.applyStatus('frozen', freezeDuration, 0);
                    // 시각 효과: 개별 적에게 얼음 이펙트
                    if (scene.vfx) {
                        scene.vfx.playEffect('freeze', m.x, m.y);
                    }
                }

                if (died) {
                    scene.onMonsterDeath(m);
                }

                hitCount++;
            });

            return hitCount > 0;
        }

    }

    window.MugRPG.SkillSystem = SkillSystem;
    // window.MugRPG.Skills = Skills; // Removed: Data is in MugRPG.Data
    // window.MugRPG.ClassSkills = ClassSkills; // Removed: Data is in MugRPG.Data
})();
