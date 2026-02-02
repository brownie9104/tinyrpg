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
        RecallScroll: { id: 'scroll_recall', name: "귀환서", type: 'consumable', value: 30, effect: 'teleport_town', power: 0, desc: "마을로 즉시 이동합니다." }
    };
})();
