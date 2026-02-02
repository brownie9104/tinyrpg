(function () {
    window.MugRPG = window.MugRPG || {};
    window.MugRPG.Data = window.MugRPG.Data || {};

    window.MugRPG.Data.UI = {
        JobSelection: {
            title: "전직",
            subtitle: "상위 직업을 선택하세요",
            emptyMessage: "이 직업에 대해 가능한 전직이 없습니다.",
            modalId: "job-selection-modal",
            containerId: "job-options"
        },
        DungeonList: {
            title: "월드 맵",
            emptyMessage: "발견된 지역이 없습니다.",
            modalId: "dungeon-list-modal",
            containerId: "dungeon-list-content",
            paginationId: "dungeon-list-pagination"
        },
        ItemDetail: {
            modalId: "item-detail-modal",
            containerId: "item-detail-content",
            actionsId: "item-detail-actions"
        }
    };
})();
