(function () {
    window.MugRPG = window.MugRPG || {};
    window.MugRPG.Data = window.MugRPG.Data || {};

    window.MugRPG.Data.Items = {
        Potion: { id: 'potion', name: "체력 물약", type: 'consumable', value: 50, effect: 'heal', power: 30, desc: "체력을 30 회복합니다." },
        Ether: { id: 'ether', name: "마나 물약", type: 'consumable', value: 80, effect: 'restore_mp', power: 20, desc: "마나를 20 회복합니다." },
        WoodenSword: { id: 'sword_wood', name: "나무 검", type: 'weapon', slot: 'weapon', value: 50, atk: 3, desc: "연습용 나무 검입니다." },
        Sword: { id: 'sword', name: "철 검", type: 'weapon', slot: 'weapon', value: 150, atk: 5, desc: "병사들이 사용하는 표준 검입니다." },
        GoblinBow: { id: 'bow_goblin', name: "고블린 궁수의 활", type: 'weapon', slot: 'weapon', value: 120, atk: 4, desc: "조잡하지만 쓸만한 활입니다." },
        OrcAxe: { id: 'axe_orc', name: "오크의 도끼", type: 'weapon', slot: 'weapon', value: 250, atk: 8, desc: "무겁고 강력한 도끼입니다." },
        Shield: { id: 'shield', name: "나무 방패", type: 'equipment', slot: 'shield', value: 50, def: 3, desc: "기본적인 방어구입니다." },
        LeatherArmor: { id: 'armor_leather', name: "가죽 갑옷", type: 'equipment', slot: 'armor', value: 200, def: 5, desc: "가볍고 질긴 갑옷입니다." },
        ClothShoes: { id: 'shoes_cloth', name: "천 신발", type: 'equipment', slot: 'shoes', value: 50, def: 1, desc: "편안한 신발입니다." },
        LeatherGloves: { id: 'gloves_leather', name: "가죽 장갑", type: 'equipment', slot: 'gloves', value: 60, def: 1, desc: "손을 보호합니다." },
        ManaRing: { id: 'ring_mana', name: "마나의 반지", type: 'equipment', slot: 'ring', value: 500, mpBonus: 20, desc: "푸른 기운이 감돕니다." },
        RabbitMeat: { id: 'meat_rabbit', name: "토끼 고기", type: 'consumable', value: 30, effect: 'heal', power: 15, desc: "신선한 고기입니다." },
        SlimeGel: { id: 'slime_gel', name: "슬라임 젤", type: 'consumable', value: 40, effect: 'heal', power: 10, desc: "끈적거리는 체력 보충제." },
        SlimeMucus: { id: 'slime_mucus', name: "오염된 점액", type: 'misc', value: 20, desc: "슬라임에게서 얻은 끈적한 액체." },
        SlimeShoes: { id: 'shoes_slime', name: "슬라임의 신발", type: 'equipment', slot: 'shoes', value: 150, def: 2, desc: "말랑말랑해서 발이 편합니다." },
        RecallScroll: { id: 'scroll_recall', name: "귀환서 (시작의 마을)", type: 'consumable', value: 30, effect: 'teleport_town', power: 0, targetTownId: 'BeginnerTown', desc: "시작의 마을로 즉시 이동합니다." },
        Scroll_BeginnerTown: { id: 'scroll_beginner', name: "귀환서 (시작의 마을)", type: 'consumable', value: 30, effect: 'teleport_town', power: 0, targetTownId: 'BeginnerTown', desc: "시작의 마을로 이동합니다." },
        Scroll_DesertOutpost: { id: 'scroll_desert', name: "귀환서 (사막 전초기지)", type: 'consumable', value: 100, effect: 'teleport_town', power: 0, targetTownId: 'DesertOutpost', desc: "사막 전초기지로 이동합니다." },
        Scroll_SnowVillage: { id: 'scroll_snow', name: "귀환서 (설원 마을)", type: 'consumable', value: 200, effect: 'teleport_town', power: 0, targetTownId: 'SnowVillage', desc: "설원 마을로 이동합니다." },

        // Story Rewards & Mid-Level Equipment
        GoblinHunterSword: { id: 'sword_goblin_hunter', name: "고블린 사냥꾼의 검", type: 'weapon', slot: 'weapon', value: 180, atk: 7, rarity: 'uncommon', rarityColor: '#4ade80', desc: "고블린을 사냥하는 데 특화된 검입니다." },
        WolfArmor: { id: 'armor_wolf', name: "늑대 가죽 갑옷", type: 'equipment', slot: 'armor', value: 250, def: 8, rarity: 'uncommon', rarityColor: '#4ade80', desc: "늑대 가죽으로 만든 튼튼한 갑옷입니다." },
        AncientRing: { id: 'ring_ancient', name: "고대 유물 반지", type: 'equipment', slot: 'ring', value: 800, str: 5, mpBonus: 15, rarity: 'rare', rarityColor: '#60a5fa', desc: "고대 문명의 신비한 힘이 깃든 반지입니다." },
        RabbitArmor: {
            id: 'armor_rabbit',
            name: "토끼 털 갑옷",
            type: 'equipment',
            slot: 'armor',
            value: 150,
            def: 1,
            rarity: 'uncommon',
            rarityColor: '#4ade80',
            desc: "부드러운 토끼 털로 만든 갑옷입니다. 차가운 기운이 감돕니다.",
            onAttackSkill: {
                skillId: 60,              // Ice Call
                chance: 0.5,             // 5%
                cooldown: 3000,           // 3초
                visualColor: '#8ef',
                message: "⚡ Ice Call!"
            }
        },

        // Monster Drop Equipment
        SpiderGloves: { id: 'gloves_spider', name: "거미줄 장갑", type: 'equipment', slot: 'gloves', value: 200, def: 3, dex: 5, rarity: 'uncommon', rarityColor: '#4ade80', desc: "거미줄로 짜여진 가벼운 장갑입니다." },
        ScorpionStinger: { id: 'weapon_scorpion_stinger', name: "전갈의 독침", type: 'weapon', slot: 'weapon', value: 600, atk: 12, rarity: 'rare', rarityColor: '#60a5fa', desc: "치명적인 독이 담긴 무기입니다.", onHitEffect: { type: 'poison', chance: 0.3, duration: 6000, power: 8 } },
        SkeletonShield: { id: 'shield_skeleton', name: "스켈레톤의 뼈 방패", type: 'equipment', slot: 'shield', value: 350, def: 12, rarity: 'uncommon', rarityColor: '#4ade80', desc: "단단한 뼈로 만든 방패입니다." },
        OrcHelmet: { id: 'helmet_orc', name: "오크 전사의 투구", type: 'equipment', slot: 'armor', value: 900, def: 15, str: 8, rarity: 'rare', rarityColor: '#60a5fa', desc: "오크 전사들이 착용하는 강력한 투구입니다." },
        TrollClub: { id: 'weapon_troll_club', name: "트롤의 곤봉", type: 'weapon', slot: 'weapon', value: 700, atk: 16, str: 5, rarity: 'rare', rarityColor: '#60a5fa', desc: "거대한 트롤의 힘이 담긴 곤봉입니다." },

        // Material Items (Crafting/Selling)
        WolfPelt: { id: 'mat_wolf_pelt', name: "늑대 가죽", type: 'misc', value: 50, rarity: 'common', rarityColor: '#fff', desc: "부드러운 늑대 가죽입니다." },
        WolfFang: { id: 'mat_wolf_fang', name: "늑대 이빨", type: 'misc', value: 35, rarity: 'common', rarityColor: '#fff', desc: "날카로운 늑대 이빨입니다." },
        SpiderWeb: { id: 'mat_spider_web', name: "거미줄", type: 'misc', value: 40, rarity: 'common', rarityColor: '#fff', desc: "질긴 거미줄입니다." },
        PoisonSac: { id: 'mat_poison_sac', name: "독주머니", type: 'misc', value: 60, rarity: 'common', rarityColor: '#fff', desc: "독이 든 주머니입니다." },
        ScorpionShell: { id: 'mat_scorpion_shell', name: "전갈 껍질", type: 'misc', value: 55, rarity: 'common', rarityColor: '#fff', desc: "단단한 전갈 껍질입니다." },
        ScorpionStingerMat: { id: 'mat_scorpion_stinger', name: "독침", type: 'misc', value: 45, rarity: 'common', rarityColor: '#fff', desc: "전갈의 독침입니다." },
        BoneFragment: { id: 'mat_bone_fragment', name: "뼈 조각", type: 'misc', value: 30, rarity: 'common', rarityColor: '#fff', desc: "오래된 뼈 조각입니다." },
        OldSword: { id: 'mat_old_sword', name: "낡은 검", type: 'misc', value: 80, rarity: 'common', rarityColor: '#fff', desc: "녹슨 낡은 검입니다." },
        OrcLeather: { id: 'mat_orc_leather', name: "오크 가죽", type: 'misc', value: 70, rarity: 'common', rarityColor: '#fff', desc: "두꺼운 오크 가죽입니다." },
        RatPelt: { id: 'mat_rat_pelt', name: "쥐 가죽", type: 'misc', value: 25, rarity: 'common', rarityColor: '#fff', desc: "거대 쥐의 가죽입니다." },
        RatTooth: { id: 'mat_rat_tooth', name: "쥐 이빨", type: 'misc', value: 20, rarity: 'common', rarityColor: '#fff', desc: "날카로운 쥐 이빨입니다." },
        TrollHide: { id: 'mat_troll_hide', name: "트롤 가죽", type: 'misc', value: 90, rarity: 'common', rarityColor: '#fff', desc: "재생력이 있는 트롤 가죽입니다." },
        RegenerationBlood: { id: 'mat_regen_blood', name: "재생의 피", type: 'misc', value: 150, rarity: 'uncommon', rarityColor: '#4ade80', desc: "트롤의 재생 능력이 담긴 피입니다." },
        GoldPouch: { id: 'mat_gold_pouch', name: "골드 파우치", type: 'consumable', value: 100, effect: 'gold', power: 50, rarity: 'common', rarityColor: '#fff', desc: "소량의 골드가 든 주머니입니다." },

        IronSword: { id: 'sword_iron', name: "강철 검", type: 'weapon', slot: 'weapon', value: 500, atk: 15, rarity: 'common', rarityColor: '#fff', desc: "날카롭고 튼튼한 검입니다." },
        MithrilSword: { id: 'sword_mithril', name: "미스릴 검", type: 'weapon', slot: 'weapon', value: 2000, atk: 35, rarity: 'rare', rarityColor: '#60a5fa', desc: "신비한 광물로 만든 검입니다." },
        IronArmor: { id: 'armor_iron', name: "강철 갑옷", type: 'equipment', slot: 'armor', value: 800, def: 20, rarity: 'common', rarityColor: '#fff', desc: "무겁지만 튼튼합니다." },
        MithrilArmor: { id: 'armor_mithril', name: "미스릴 갑옷", type: 'equipment', slot: 'armor', value: 3000, def: 50, rarity: 'rare', rarityColor: '#60a5fa', desc: "가볍고 매우 튼튼합니다." },

        // Boss Drops
        SlimeRing: { id: 'ring_slime', name: "킹 슬라임의 반지", type: 'equipment', slot: 'ring', value: 1000, def: 2, str: 3, rarity: 'legendary', rarityColor: '#fbbf24', desc: "말랑말랑한 기운이 담긴 반지입니다." },
        RatDagger: { id: 'dagger_rat', name: "쥐들의 왕 단검", type: 'weapon', slot: 'weapon', value: 1200, atk: 18, dex: 10, rarity: 'legendary', rarityColor: '#fbbf24', desc: "맹독이 발려있는 단검입니다.", onHitEffect: { type: 'poison', chance: 0.5, duration: 8000, power: 10 } },
        IceSword: { id: 'sword_ice', name: "얼음 검", type: 'weapon', slot: 'weapon', value: 1500, atk: 20, rarity: 'legendary', rarityColor: '#fbbf24', desc: "차가운 기운이 서려있습니다.", onHitEffect: { type: 'freeze', chance: 0.3, duration: 3000 } }
    };
})();
