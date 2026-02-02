(function () {
    window.MugRPG = window.MugRPG || {};
    window.MugRPG.Data = window.MugRPG.Data || {};

    window.MugRPG.Data.NPCs = [
        {
            id: 'elder',
            name: "촌장",
            type: 'quest',
            offset: { x: 0, y: 0 }, // Relative center
            dialogs: ["안전한 쉼터에 오신 것을 환영하네.", "던전은 동쪽 끝에 있다네.", "조심해서 다니게나."],
            config: { questType: 'kill', color: '#f4e', minTier: 1, maxTier: 2, maxQuests: 2 }
        },
        {
            id: 'merchant',
            name: "상인",
            type: 'merchant',
            offset: { x: 4, y: 2 },
            dialogs: ["최고급 물건들이 들이 있어요!", "물약? 검? 말씀만 하세요!", "세상은 돈으로 굴러가지, 친구."],
            config: {}
        },
        {
            id: 'villager',
            name: "마을 주민",
            type: 'villager',
            offset: { x: -3, y: -3 },
            dialogs: ["여긴 평화롭네요.", "밖에 있는 몬스터들을 보셨나요?", "저도 당신처럼 모험가가 되고 싶어요."],
            config: {}
        },
        {
            id: 'slime_researcher',
            name: "슬라임 연구원",
            type: 'quest',
            offset: { x: 2, y: -4 },
            dialogs: ["슬라임은 정말 매혹적인 생명체야.", "연구를 위한 샘플이 더 필요해.", "독특한 슬라임을 본 적 있나?"],
            config: { questType: 'collect', color: '#4ee', minTier: 1, maxTier: 1, maxQuests: 2 }
        },
        {
            id: 'job_instructor',
            name: "그랜드 마스터",
            type: 'instructor',
            offset: { x: -3, y: 3 },
            dialogs: ["자네에게서 잠재력이 보이는군.", "더 높은 경지에 오를 준비가 되었나?", "신중하게 길을 선택하게."],
            config: {}
        }
    ];
})();
