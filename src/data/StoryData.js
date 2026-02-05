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
                description: "마을 근처의 토끼를 5마리 처치하세요.",
                trigger: "kill_monster",
                target: "Rabbit",
                count: 5,
                recommendedLevel: { min: 1, max: 3 },
                nextId: 2.5,
                reward: {
                    exp: 100,
                    item: "armor_rabbit",
                    itemCount: 1
                }
            },
            2.5: {
                id: 2.5,
                title: "첫 시련 완료",
                description: "[의문의 안내자]에게 돌아가 보고하세요.",
                trigger: "talk_npc",
                target: "StoryGuide_Beginner",
                startDialogue: [
                    "안내자: 훌륭합니다! 당신의 잠재력이 보이는군요.",
                    "안내자: 이 갑옷을 받으십시오. 특별한 힘이 깃들어 있습니다.",
                    "안내자: 이제 더 강한 적과 맞서볼 시간입니다."
                ],
                nextId: 3,
                reward: { exp: 50, gold: 50 }
            },
            3: {
                id: 3,
                title: "슬라임 토벌",
                description: "슬라임 늪지대에서 슬라임을 5마리 처치하세요.",
                trigger: "kill_monster",
                target: "Slime",
                count: 5,
                recommendedLevel: { min: 2, max: 5 },
                nextId: 3.5,
                reward: { exp: 150, item: "potion", itemCount: 3 }
            },
            3.5: {
                id: 3.5,
                title: "자격 증명",
                description: "마을의 [의문의 안내자]에게 돌아가 보고하세요.",
                trigger: "talk_npc",
                target: "StoryGuide_Beginner",
                startDialogue: [
                    "안내자: 실력이 제법이군요. 이 정도면 충분합니다.",
                    "안내자: 이제 더 넓은 세상으로 나갈 준비가 되었습니다.",
                    "안내자: 하지만 그 전에... 마을 근처 숲에 고블린들이 출몰하고 있습니다.",
                    "안내자: 그들을 처치하고 오면 특별한 보상을 드리겠습니다."
                ],
                nextId: 4,
                reward: { exp: 200, gold: 500 }
            },
            3.5: {
                id: 3.5,
                title: "숲의 위협",
                description: "마을 근처 숲의 고블린을 5마리 처치하세요 (Lv.5-7 권장).",
                trigger: "kill_monster",
                target: "Goblin",
                count: 5,
                nextId: 3.6,
                reward: { exp: 300, item: "sword_goblin_hunter", itemCount: 1 }
            },
            3.6: {
                id: 3.6,
                title: "승리의 보고",
                description: "마을의 [의문의 안내자]에게 고블린 처치를 보고하세요.",
                trigger: "talk_npc",
                target: "StoryGuide_Beginner",
                startDialogue: [
                    "안내자: 고블린들을 처치했군요! 훌륭합니다.",
                    "안내자: 하지만 아직 안심하기는 이릅니다.",
                    "안내자: 숲 깊은 곳에서 늑대 무리가 목격되었습니다.",
                    "안내자: 이들을 처리하지 않으면 마을이 위험할 것입니다."
                ],
                nextId: 3.7,
                reward: { exp: 200, gold: 300 }
            },
            3.7: {
                id: 3.7,
                title: "늑대 무리",
                description: "숲 깊은 곳의 늑대를 8마리 처치하세요 (Lv.7-10 권장).",
                trigger: "kill_monster",
                target: "Wolf",
                count: 8,
                nextId: 3.8,
                reward: { exp: 500, item: "armor_wolf", itemCount: 1 }
            },
            3.8: {
                id: 3.8,
                title: "여정의 준비",
                description: "마을의 [의문의 안내자]에게 늑대 처치를 보고하세요.",
                trigger: "talk_npc",
                target: "StoryGuide_Beginner",
                startDialogue: [
                    "안내자: 늑대 무리까지 처치하다니, 당신의 실력은 의심의 여지가 없군요.",
                    "안내자: 이제 더 먼 곳으로 떠날 때입니다.",
                    "안내자: 사막 전초기지로 가십시오. 그곳의 안내자가 당신을 기다리고 있을 것입니다.",
                    "안내자: 행운을 빕니다, 용사여."
                ],
                nextId: 4,
                reward: { exp: 300, gold: 500 }
            },
            4: {
                id: 4,
                title: "새로운 여정",
                description: "[사막 전초기지]로 이동하여 [사막의 안내자]를 만나세요 (Lv.8 권장).",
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
                nextId: 5.5,
                reward: { exp: 1000, item: "scroll_recall_beginner", itemCount: 1 }
            },
            5.5: {
                id: 5.5,
                title: "고대 유적의 단서",
                description: "[사막의 안내자]에게 거대 쥐 처치를 보고하세요.",
                trigger: "talk_npc",
                target: "StoryGuide_Desert",
                startDialogue: [
                    "사막 안내자: 거대 쥐들을 처리했군요. 수고하셨습니다.",
                    "사막 안내자: 이제 고대 유적으로 가는 길이 열렸습니다.",
                    "사막 안내자: 하지만 조심하십시오. 유적 안에는 언데드들이 배회하고 있습니다.",
                    "사막 안내자: 특히 스켈레톤들이 많으니 주의하시길."
                ],
                nextId: 4.5,
                reward: { exp: 500, gold: 800 }
            },
            4.5: {
                id: 4.5,
                title: "동굴 탐험",
                description: "어둠의 동굴에 있는 스켈레톤을 10마리 처치하세요 (Lv.15-18 권장).",
                trigger: "kill_monster",
                target: "Skeleton",
                count: 10,
                nextId: 4.8,
                reward: { exp: 1500, item: "ring_ancient", itemCount: 1 }
            },
            4.8: {
                id: 4.8,
                title: "유물의 발견",
                description: "[사막의 안내자]에게 동굴 탐험 결과를 보고하세요.",
                trigger: "talk_npc",
                target: "StoryGuide_Desert",
                startDialogue: [
                    "사막 안내자: 고대 유적을 탐험하고 돌아오셨군요!",
                    "사막 안내자: 그 반지... 고대 문명의 유물입니다. 잘 간직하십시오.",
                    "사막 안내자: 이제 마지막 관문만 남았습니다.",
                    "사막 안내자: 설원을 넘어 마왕성으로 향하십시오. 운명이 당신을 기다리고 있습니다."
                ],
                nextId: 6,
                reward: { exp: 800, gold: 1200 }
            },
            6: {
                id: 6,
                title: "설원으로",
                description: "[설원 마을]로 이동하여 [설원의 안내자]를 찾으세요 (Lv.20 권장).",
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
