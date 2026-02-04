(function () {
    window.MugRPG = window.MugRPG || {};
    window.MugRPG.Data = window.MugRPG.Data || {};

    window.MugRPG.Data.NPCs = [
        {
            id: 'Elder',
            name: "촌장",
            type: 'quest',
            offset: { x: 0, y: 0 },
            dialogs: ["안전한 쉼터에 오신 것을 환영하네.", "던전은 동쪽 끝에 있다네.", "조심해서 다니게나."],
            config: { questType: 'kill', color: '#f4e', minTier: 1, maxTier: 2, maxQuests: 2 }
        },
        {
            id: 'Merchant',
            name: "상인",
            type: 'merchant',
            offset: { x: 4, y: 2 },
            dialogs: ["최고급 물건들이 들이 있어요!", "물약? 검? 말씀만 하세요!", "세상은 돈으로 굴러가지, 친구."],
            config: {}
        },
        {
            id: 'Villager',
            name: "마을 주민",
            type: 'villager',
            offset: { x: -3, y: -3 },
            dialogs: ["여긴 평화롭네요.", "밖에 있는 몬스터들을 보셨나요?", "저도 당신처럼 모험가가 되고 싶어요."],
            config: {}
        },
        {
            id: 'SlimeResearcher',
            name: "슬라임 연구원",
            type: 'quest',
            offset: { x: 2, y: -4 },
            dialogs: ["슬라임은 정말 매혹적인 생명체야.", "연구를 위한 샘플이 더 필요해.", "독특한 슬라임을 본 적 있나?"],
            config: { questType: 'collect', color: '#4ee', minTier: 1, maxTier: 1, maxQuests: 2 }
        },
        {
            id: 'JobInstructor', // Renamed from job_instructor
            name: "그랜드 마스터",
            type: 'instructor',
            offset: { x: -3, y: 3 },
            dialogs: ["자네에게서 잠재력이 보이는군.", "더 높은 경지에 오를 준비가 되었나?", "신중하게 길을 선택하게."],
            config: {}
        },
        {
            id: 'Healer',
            name: "치료사",
            type: 'healer',
            offset: { x: -2, y: 0 },
            dialogs: ["다치셨군요. 치료해 드릴까요?", "빛의 축복이 함께하길.", "항상 건강하세요."],
            config: {}
        },
        {
            id: 'DesertMerchant',
            name: "사막 상인",
            type: 'merchant',
            offset: { x: 0, y: 0 },
            dialogs: ["사막에선 물이 금보다 귀하지.", "희귀한 사막 물품을 보고 가시오.", "열사병 조심하게."],
            config: {}
        },
        {
            id: 'Mercenary',
            name: "용병",
            type: 'quest',
            offset: { x: 2, y: 2 },
            dialogs: ["돈만 주면 뭐든 하지.", "사막 쥐들이 너무 설쳐서 문제야.", "일거리가 필요해?"],
            config: { questType: 'kill', color: '#a85', minTier: 2, maxTier: 3, maxQuests: 2 }
        },
        {
            id: 'IceWizard',
            name: "얼음 마법사",
            type: 'quest',
            offset: { x: 0, y: 0 },
            dialogs: ["이 추위가 느껴지나?", "설원의 정령들이 불안정해.", "마법 연구를 도와주겠나?"],
            config: { questType: 'collect', color: '#aaf', minTier: 3, maxTier: 4, maxQuests: 2 }
        },
        {
            id: 'King',
            name: "국왕",
            type: 'quest',
            offset: { x: 0, y: -4 },
            dialogs: ["짐의 나라에 온 것을 환영하노라.", "왕국을 위협하는 존재들이 많다.", "용사여, 힘을 빌려주게."],
            config: { questType: 'kill', color: '#fd0', minTier: 4, maxTier: 5, maxQuests: 3 }
        },
        {
            id: 'GrandWizard',
            name: "대마법사",
            type: 'quest',
            offset: { x: -4, y: 0 },
            dialogs: ["마나의 흐름이... 심상치 않군.", "심연에서 무언가 깨어나고 있어.", "지식을 탐구하는가?"],
            config: { questType: 'collect', color: '#baffc9', minTier: 4, maxTier: 5, maxQuests: 2 }
        },
        {
            id: 'RoyalMerchant',
            name: "왕실 상인",
            type: 'merchant',
            offset: { x: 4, y: 0 },
            dialogs: ["왕실에 납품하는 최상품들입니다.", "가격은 좀 비싸지만 품질은 보장하죠.", "구경하세요."],
            config: {}
        },
        // --- Story Guides ---
        {
            id: 'StoryGuide_Beginner',
            name: "의문의 안내자",
            type: 'mainStory',
            offset: { x: 1, y: 1 },
            dialogs: ["운명이 당신을 부르고 있습니다.", "이 세계는 위험에 처해 있습니다."],
            config: { color: '#ffcc00' }
        },
        {
            id: 'StoryGuide_Desert',
            name: "사막의 안내자",
            type: 'mainStory',
            offset: { x: 1, y: 1 },
            dialogs: ["모래바람 속에서 기다리고 있었습니다.", "사막의 시련을 통과해야 합니다."],
            config: { color: '#ffcc00' }
        },
        {
            id: 'StoryGuide_Snow',
            name: "설원의 안내자",
            type: 'mainStory',
            offset: { x: 1, y: 1 },
            dialogs: ["이 추위도 당신을 막을 순 없군요.", "차가운 진실을 마주할 준비가 되셨습니까?"],
            config: { color: '#ffcc00' }
        },
        {
            id: 'StoryGuide_Capital',
            name: "왕국의 예언자",
            type: 'mainStory',
            offset: { x: 1, y: 1 },
            dialogs: ["마침내 여기까지 오셨군요.", "왕국의 운명이 당신 손에 달려있습니다."],
            config: { color: '#ffcc00' }
        }
    ];
})();
