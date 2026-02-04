(function () {
    window.MugRPG = window.MugRPG || {};
    window.MugRPG.Data = window.MugRPG.Data || {};

    window.MugRPG.Data.Story = {
        Steps: {
            1: {
                id: 1,
                title: "운명의 부름",
                description: "마을의 [의문의 안내자]를 만나 이야기를 들어보세요.",
                trigger: "talk_npc",
                target: "StoryGuide_Beginner",
                startDialogue: [
                    "안내자: 기다리고 있었습니다. 당신이 바로 예언의 주인공이시군요.",
                    "안내자: 마왕의 부하들이 이 땅을 침식하고 있습니다. 당신의 힘이 필요합니다.",
                    "안내자: 우선 마을 주변의 위협을 제거하여 자질을 증명해 보이십시오."
                ],
                nextId: 2,
                reward: { exp: 50, gold: 100 }
            },
            2: {
                id: 2,
                title: "첫 번째 시련",
                description: "마을 근처의 슬라임을 5마리 처치하세요.",
                trigger: "kill_monster",
                target: "Slime",
                count: 5,
                nextId: 3,
                reward: { exp: 100, item: "potion", itemCount: 3 }
            },
            3: {
                id: 3,
                title: "자격 증명",
                description: "마을의 [의문의 안내자]에게 돌아가 보고하세요.",
                trigger: "talk_npc",
                target: "StoryGuide_Beginner",
                startDialogue: [
                    "안내자: 실력이 제법이군요. 이 정도면 충분합니다.",
                    "안내자: 이제 더 넓은 세상으로 나갈 준비가 되었습니다."
                ],
                nextId: 4,
                reward: { exp: 200, gold: 500 }
            },
            4: {
                id: 4,
                title: "새로운 여정",
                description: "[사막 전초기지]로 이동하여 [사막의 안내자]를 만나세요 (Lv.10 권장).",
                trigger: "talk_npc",
                target: "StoryGuide_Desert",
                startDialogue: [
                    "사막 안내자: 훌륭합니다. 여기까지 무사히 오셨군요.",
                    "사막 안내자: 이 사막에는 고대 유적이 잠들어 있습니다. 하지만 쥐 떼가 길을 막고 있죠."
                ],
                nextId: 5,
                reward: { exp: 500, gold: 1000 }
            },
            5: {
                id: 5,
                title: "사막의 위협",
                description: "사막의 거대 쥐를 10마리 처치하세요.",
                trigger: "kill_monster",
                target: "GiantRat",
                count: 10,
                nextId: 6,
                reward: { exp: 1000, item: "scroll_recall_beginner", itemCount: 1 }
            },
            6: {
                id: 6,
                title: "설원으로",
                description: "[설원 마을]로 이동하여 [설원의 안내자]를 찾으세요 (Lv.25 권장).",
                trigger: "talk_npc",
                target: "StoryGuide_Snow",
                startDialogue: [
                    "설원 안내자: 차가운 바람을 뚫고 오느라 고생하셨습니다.",
                    "설원 안내자: 이제 마왕성으로 가는 길이 머지 않았습니다."
                ],
                nextId: 7,
                reward: { exp: 2000, gold: 2000 }
            }
            // Add more steps as needed
        }
    };
})();
