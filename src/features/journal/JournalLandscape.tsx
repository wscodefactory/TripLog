// 여행 기록의 표지에 사용하는 산과 비행 경로예요.
export default function JournalLandscape() {
    return (
        <svg className="journal-landscape" viewBox="0 0 680 300" aria-hidden="true" preserveAspectRatio="xMaxYMid slice">
            <defs>
                <linearGradient id="dusk" x2="0.15" y2="1">
                    <stop stopColor="#e9a23c" />
                    <stop offset=".64" stopColor="#ffd481" />
                    <stop offset="1" stopColor="#fff3ce" />
                </linearGradient>
                <linearGradient id="mist">
                    <stop stopColor="var(--banner-start)" />
                    <stop offset="1" stopColor="var(--banner-start)" stopOpacity="0" />
                </linearGradient>
            </defs>
            <path fill="url(#dusk)" d="M0 0h680v300H0z" />
            <circle cx="480" cy="153" r="81" fill="#fff7cb" opacity=".18" />
            <circle cx="480" cy="153" r="60" fill="#fff0c3" />
            <path fill="#fffdf3" opacity=".62" d="M316 130h143q-24-6-47-6-25-29-50-2-21-6-46 8M536 77h136q-26-6-50-6-24-23-42-3-23-2-44 9" />
            <path fill="#d59654" d="M0 232V130l92 28 44-20 52 18 63-9 49 20 48-14 58 31 32-9 42 20 73-46 34 14 93-57v194H0z" />
            <path fill="#a86235" d="M0 120l130 56 48-16 32 15 92 9 74 24 132-2 42-23 22 4 45-22 63-18v153H0z" />
            <path fill="#f5c471" d="M0 212h680v88H0z" />
            <path fill="#fff1cd" d="M424 218h104l-61 3 40 3-75 3 29 4-68 2 59-6-18-3 32-4z" />
            <path fill="#744222" d="M0 125l92 31 87 6 57 25 34 5 38 19 42 9 58 4-53 4 34 4-34 4 129 21L0 300zM680 175l-53 14-38 27-73 13 94 6 70 6z" />
            <path fill="#472815" d="M0 172l149 38 65 5 106 41 94 16 74 28H0zM680 207l-52 23-40 2-45 17-59 13-45 16-64 22h305z" />
            <path fill="url(#mist)" d="M0 0h322v300H0z" />
            <path className="flight-trail" d="M63 179C258 216 368 66 297 68c-72 2 12 113 252-21" fill="none"
                stroke="#fff" strokeOpacity=".84" strokeWidth="2" strokeLinecap="round" strokeDasharray="5 8" />
            <g className="paper-plane">
                <path fill="white" d="M545 40l57-17-32 46-4-19z" />
                <path fill="#fff7de" d="M566 50l36-27-46 24-2 13z" />
                <path fill="#f8b74d" d="M554 60l12-10 1 6z" />
            </g>
        </svg>
    );
}
