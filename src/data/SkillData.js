(function () {
    window.MugRPG = window.MugRPG || {};
    window.MugRPG.Data = window.MugRPG.Data || {};

    window.MugRPG.Data.Skills = {
        0: { name: '기본 베기', type: 'melee', damage: 20, cooldown: 500 },
        1: { name: '활 쏘기', type: 'projectile', damage: 15, cooldown: 800 },
        2: { name: '화염구', type: 'projectile-explode', damage: 40, cooldown: 1500 },
        3: { name: '부채꼴 브레스', type: 'area-cone', damage: 30, cooldown: 2000 },

        4: { name: '회전 베기', type: 'area-self', damage: 25, cooldown: 3000 },
        5: { name: '멀티 샷', type: 'projectile-spread', damage: 15, cooldown: 2500 },
        6: { name: '메테오 스트라이크', type: 'area-target', damage: 80, cooldown: 5000 },
        7: { name: '천둥 벼락', type: 'area-self-large', damage: 40, cooldown: 4000 },
        8: { name: '피의 갈망', type: 'buff', damage: 0, cooldown: 10000, duration: 5000 },
        9: { name: '회복', type: 'buff-hot', damage: 0, heal: 0, scale: 0.05, cooldown: 8000, duration: 5000 }, // 5% per sec
        10: { name: '그림자 이동', type: 'teleport-attack', damage: 40, cooldown: 5000 },
        11: { name: '칼날 춤', type: 'area-self', damage: 30, cooldown: 4000 },

        // Mage - Necromancer
        20: { name: '해골 소환', type: 'summon', summonId: 'Skeleton', damage: 0, cooldown: 15000, duration: 60000 },
        21: { name: '부활', type: 'revive', damage: 0, cooldown: 20000, duration: 60000 },

        // Mage - Archmage
        22: { name: '천둥 강타', type: 'area-lightning', damage: 100, cooldown: 10000 },
        23: { name: '연쇄 번개', type: 'chain-projectile', damage: 60, cooldown: 6000 },

        // Warrior - Berserker
        15: { name: '피의 폭발', type: 'self-explode-buff', damage: 100, costHp: 0.15, cooldown: 12000, duration: 8000 }, // New ID to avoid confusion or reuse 8

        // Warrior - Berserker
        30: { name: '도약 강타', type: 'leap-attack', damage: 60, range: 8, cooldown: 6000 },

        // Warrior - Paladin
        31: { name: '제네시스', type: 'area-genesis', damage: 200, cooldown: 15000 }, // High damage, large area

        // Rogue - Assassin
        40: { name: '처형', type: 'melee-execute', damage: 150, cooldown: 15000 },

        // Rogue - Duelist
        41: { name: '회피', type: 'buff-dodge', damage: 0, cooldown: 20000, duration: 5000 },

        // Archer - Sniper
        50: { name: '헤드샷', type: 'sniper-headshot', damage: 10, range: 9, targets: 3, cooldown: 2000 },
        52: { name: '연사', type: 'rapid-spread', damage: 20, cooldown: 8000 },

        // Archer - Hunter
        51: { name: '곰 소환', type: 'summon', summonId: 'Bear', damage: 0, cooldown: 20000, duration: 60000 },
        53: { name: '스매쉬', type: 'monster-smash', damage: 40, cooldown: 5000, isMonster: true },
        54: { name: '난사', type: 'dash-attack', damage: 30, range: 3, distance: 5, cooldown: 5000 },

        // Monster Skills
        100: { name: '몬스터 베기', type: 'melee', damage: 0, cooldown: 1000, isMonster: true }, // damage = 0 means uses base atk
        101: { name: '몬스터 사격', type: 'projectile', damage: 0, cooldown: 2000, isMonster: true },

        // Equipment Skills (60-99)
        60: {
            name: 'Ice Call',
            nameKo: '얼음 소환',
            type: 'area-freeze',
            damage: 20,
            range: 2,
            freezeDuration: 2000,
            cooldown: 0,
            isEquipmentSkill: true,
            desc: "주변 2범위의 적을 얼리고 피해를 입힙니다."
        },

        // Boss Skills
        200: { name: '킹 슬라임 점프', type: 'area-self-large', damage: 150, cooldown: 8000, isMonster: true }, // Large AOE
        201: { name: '쥐 떼의 분노', type: 'buff', damage: 0, cooldown: 15000, duration: 8000, isMonster: true } // Atk Speed Buff logic needs implementation in Monster.js? Or generic buff?
    };

    window.MugRPG.Data.Subclasses = {
        'Mage': [
            { id: 'Necromancer', name: '네크로맨서', desc: '언데드 아군을 소환합니다.' },
            { id: 'Archmage', name: '아크메이지', desc: '강력한 원소 마법을 다룹니다.' }
        ],
        'Warrior': [
            { id: 'Berserker', name: '버서커', desc: '순수한 파괴력에 집중합니다.' },
            { id: 'Paladin', name: '팔라딘', desc: '방어적인 신성 전사입니다.' }
        ],
        'Rogue': [
            { id: 'Assassin', name: '어쌔신', desc: '치명적인 단일 대상 공격을 합니다.' },
            { id: 'Duelist', name: '듀얼리스트', desc: '회피와 광역 공격의 달인입니다.' }
        ],
        'Archer': [
            { id: 'Sniper', name: '스나이퍼', desc: '장거리 정밀 사격을 합니다.' },
            { id: 'Hunter', name: '헌터', desc: '야수와 무차별 사격을 이용합니다.' }
        ]
    };

    window.MugRPG.Data.ClassSkills = {
        'Mage': [
            { id: 2, level: 1 }, // Fireball
            { id: 3, level: 5 }, // Cone Breath
            { id: 6, level: 10 }  // Meteor Strike (Base)
        ],
        'Necromancer': [
            { id: 20, level: 15 }, // Summon Skeleton
            { id: 21, level: 20 } // Revive
        ],
        'Archmage': [
            { id: 22, level: 15 }, // Meteor (Stronger)
            { id: 23, level: 20 } // Chain Lightning
        ],
        'Warrior': [
            { id: 0, level: 1 }, // Basic Slash
            { id: 7, level: 5 }, // Thunder Clap
            { id: 4, level: 10 }  // Whirlwind
        ],
        'Berserker': [
            { id: 15, level: 15 }, // Blood Explosion
            { id: 30, level: 20 } // Leap Slam (Replaces Whirlwind Slash)
        ],
        'Paladin': [
            { id: 9, level: 15 }, // Recovery
            { id: 31, level: 20 } // Genesis
        ],
        'Archer': [
            { id: 1, level: 1 }, // Bow Shot
            { id: 5, level: 5 },  // Multi-Shot
            { id: 3, level: 10 } // Cone Breath
        ],
        'Sniper': [
            { id: 50, level: 15 }, // Headshot
            { id: 52, level: 20 } // Rapid Fire
        ],
        'Hunter': [
            { id: 51, level: 15 }, // Summon Bear
            { id: 54, level: 20 } // Strafing Run (Nansa)
        ],
        'Rogue': [
            { id: 0, level: 1 },
            { id: 1, level: 5 }, // Knife Throw (using bow shot for now)
            { id: 11, level: 10 } // Blade Dance (Base)
        ],
        'Assassin': [
            { id: 10, level: 15 }, // Shadow Step
            { id: 40, level: 20 } // Execute
        ],
        'Duelist': [
            { id: 11, level: 15 }, // Blade Dance
            { id: 41, level: 20 } // Evasion
        ],
        'Adventurer': [
            { id: 0, level: 1 } // Basic Slash
        ]
    };
})();
