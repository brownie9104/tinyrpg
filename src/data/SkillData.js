(function () {
    window.MugRPG = window.MugRPG || {};
    window.MugRPG.Data = window.MugRPG.Data || {};

    window.MugRPG.Data.Skills = {
        0: { name: 'Basic Slash', type: 'melee', damage: 10, cooldown: 500 },
        1: { name: 'Bow Shot', type: 'projectile', damage: 5, cooldown: 800 },
        2: { name: 'Fireball', type: 'projectile-explode', damage: 15, cooldown: 1500 },
        3: { name: 'Cone Breath', type: 'area-cone', damage: 8, cooldown: 2000 },

        4: { name: 'Whirlwind', type: 'area-self', damage: 8, cooldown: 3000 },
        5: { name: 'Multi-Shot', type: 'projectile-spread', damage: 5, cooldown: 2500 },
        6: { name: 'Meteor Strike', type: 'area-target', damage: 25, cooldown: 5000 },
        7: { name: 'Thunder Clap', type: 'area-self-large', damage: 12, cooldown: 4000 },

        // Monster Skills
        100: { name: 'Monster Slash', type: 'melee', damage: 0, cooldown: 1000, isMonster: true }, // damage = 0 means uses base atk
        101: { name: 'Monster Shot', type: 'projectile', damage: 0, cooldown: 2000, isMonster: true }
    };

    window.MugRPG.Data.ClassSkills = {
        'Mage': [
            { id: 2, level: 1 }, // Fireball
            { id: 3, level: 3 }, // Cone Breath (Ice?)
            { id: 6, level: 5 }  // Meteor Strike
        ],
        'Warrior': [
            { id: 0, level: 1 }, // Basic Slash
            { id: 7, level: 3 }, // Thunder Clap
            { id: 4, level: 5 }  // Whirlwind
        ],
        'Archer': [
            { id: 1, level: 1 }, // Bow Shot
            { id: 5, level: 3 },  // Multi-Shot
            { id: 3, level: 5 } // Cone Breath (Ice?)
        ],
        'Adventurer': [
            { id: 0, level: 1 } // Basic Slash
        ]
    };
})();
