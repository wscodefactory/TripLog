export const sampleWalkingGraph = {
    "경복궁 입구": [
        { to: "횡단보도", distance: 80 },
        { to: "골목 입구", distance: 50 },
    ],
    "횡단보도": [
        { to: "경복궁 입구", distance: 80 },
        { to: "맛집", distance: 40 },
    ],
    "골목 입구": [
        { to: "경복궁 입구", distance: 50 },
        { to: "맛집", distance: 100 },
    ],
    "맛집": [
        { to: "횡단보도", distance: 40 },
        { to: "골목 입구", distance: 100 },
    ],
};