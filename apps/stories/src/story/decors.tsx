import { Kitchen } from "../scenes/Kitchen";
import { THEME as T } from "../styles/theme";

// Décors vectoriels PROVISOIRES (style A), en attendant la bibliothèque générée une fois par IA (étape 3).
// Tous partagent le même sol (y = 1450) ; le détail est en haut et à droite pour laisser la place au héros.
export const DECORS = ["kitchen", "street", "bedroom", "office", "bank", "beach"] as const;
export type DecorName = (typeof DECORS)[number];
export const GROUND = 1450;

const ol = { stroke: T.ink, strokeWidth: 6, strokeLinejoin: "round" as const };

const Floor: React.FC<{ fill: string; line?: string }> = ({ fill, line = T.ink }) => (
  <g>
    <rect x={0} y={GROUND} width={1080} height={470} fill={fill} />
    <line x1={0} y1={GROUND} x2={1080} y2={GROUND} stroke={line} strokeWidth={7} />
  </g>
);

const Window: React.FC<{ x: number; y: number; w: number; h: number; sky?: string }> = ({ x, y, w, h, sky = T.sky }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={16} fill={sky} {...ol} />
    <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke={T.ink} strokeWidth={12} />
    <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} stroke={T.ink} strokeWidth={12} />
  </g>
);

const Street = () => (
  <g>
    <rect width={1080} height={1920} fill="#8FD3FF" />
    <circle cx={880} cy={420} r={70} fill="#FFF3A6" />
    {[
      [-20, 640, 260, "#F28B66"], [230, 520, 240, "#FFC857"], [460, 700, 230, "#7FC8A9"], [680, 560, 250, "#B39DDB"], [920, 660, 200, "#F28B66"],
    ].map(([x, y, w, c], i) => (
      <g key={i}>
        <rect x={x as number} y={y as number} width={w as number} height={GROUND - (y as number)} fill={c as string} {...ol} />
        {Array.from({ length: 6 }, (_, k) => (
          <rect key={k} x={(x as number) + 35 + (k % 2) * ((w as number) / 2 - 10)} y={(y as number) + 50 + Math.floor(k / 2) * 150}
            width={60} height={80} rx={8} fill="#FFF8D6" {...ol} strokeWidth={5} />
        ))}
      </g>
    ))}
    <Floor fill="#C9CCD1" />
    <rect x={0} y={1640} width={1080} height={280} fill="#5B5F66" />
    {[0, 1, 2, 3].map((i) => <rect key={i} x={60 + i * 280} y={1760} width={150} height={18} rx={9} fill="#FFFFFF" />)}
    <g>
      <line x1={950} y1={GROUND} x2={950} y2={980} stroke={T.ink} strokeWidth={14} />
      <circle cx={950} cy={960} r={34} fill="#FFF3A6" {...ol} />
    </g>
  </g>
);

const Bedroom = () => (
  <g>
    <rect width={1080} height={1920} fill="#C7B8EA" />
    <Window x={90} y={560} w={300} h={300} sky="#26305C" />
    <circle cx={300} cy={640} r={34} fill="#FFF3A6" />
    <rect x={640} y={560} width={220} height={290} rx={10} fill="#FFFFFF" {...ol} />
    <path d="M 680 800 L 750 660 L 820 800 Z" fill={T.cap} />
    <Floor fill="#A98467" />
    <rect x={580} y={1210} width={520} height={240} rx={20} fill="#6C8EBF" {...ol} />
    <rect x={560} y={1090} width={50} height={360} rx={12} fill="#7A5235" {...ol} />
    <rect x={640} y={1150} width={190} height={90} rx={40} fill="#FFFFFF" {...ol} />
    <rect x={580} y={1300} width={520} height={60} fill="#5574A6" />
  </g>
);

const Office = () => (
  <g>
    <rect width={1080} height={1920} fill="#DCE6F0" />
    <Window x={560} y={520} w={420} h={340} sky="#9ED8FF" />
    {[600, 690, 780, 870].map((x, i) => (
      <rect key={i} x={x} y={700 - i * 30} width={70} height={160 + i * 30} fill="#7A8FA6" />
    ))}
    <Floor fill="#8C9AAE" />
    <rect x={560} y={1170} width={520} height={34} rx={8} fill="#B07D4F" {...ol} />
    <rect x={600} y={1204} width={30} height={246} fill="#8A5E36" {...ol} />
    <rect x={1010} y={1204} width={30} height={246} fill="#8A5E36" {...ol} />
    <rect x={720} y={980} width={260} height={170} rx={12} fill="#2E3440" {...ol} />
    <rect x={740} y={1000} width={220} height={130} rx={6} fill="#88C0D0" />
    <rect x={830} y={1150} width={40} height={22} fill="#2E3440" />
    <rect x={110} y={1290} width={110} height={160} rx={14} fill="#E07A5F" {...ol} />
    <path d="M 165 1290 Q 100 1180 130 1120 M 165 1290 Q 170 1160 200 1110 M 165 1290 Q 230 1200 250 1170" fill="none" stroke="#3E8A4A" strokeWidth={18} strokeLinecap="round" />
  </g>
);

const Bank = () => (
  <g>
    <rect width={1080} height={1920} fill="#F3E6C8" />
    {[120, 360, 600, 840].map((x) => (
      <rect key={x} x={x} y={480} width={70} height={970} fill="#E4D3AE" {...ol} />
    ))}
    <Floor fill="#C2A878" />
    <rect x={560} y={1130} width={520} height={320} fill="#7A5235" {...ol} />
    <rect x={560} y={880} width={520} height={250} fill="#BFE3F0" opacity={0.85} {...ol} />
    <rect x={540} y={1110} width={560} height={30} fill="#5C3D27" {...ol} />
    <circle cx={820} cy={680} r={110} fill="#FFC928" {...ol} />
    <text x={820} y={725} textAnchor="middle" fontSize={130} fontWeight={800} fill={T.ink} fontFamily={T.font}>€</text>
  </g>
);

const Beach = () => (
  <g>
    <rect width={1080} height={1920} fill="#8FD3FF" />
    <circle cx={850} cy={520} r={90} fill="#FFE066" />
    <rect x={0} y={1050} width={1080} height={300} fill="#3FA7D6" />
    <path d="M 0 1080 Q 90 1050 180 1080 T 360 1080 T 540 1080 T 720 1080 T 900 1080 T 1080 1080" fill="none" stroke="#FFFFFF" strokeWidth={8} />
    <rect x={0} y={1300} width={1080} height={620} fill="#F6D58E" />
    <line x1={0} y1={GROUND} x2={1080} y2={GROUND} stroke="#E0B865" strokeWidth={5} />
    <path d="M 900 1450 L 930 1000" stroke="#7A5235" strokeWidth={18} />
    <path d="M 780 1060 Q 930 880 1080 1060 Z" fill="#E8576B" {...ol} />
    <path d="M 150 1450 Q 120 1150 180 900" fill="none" stroke="#8A5E36" strokeWidth={30} strokeLinecap="round" />
    <path d="M 180 900 Q 60 860 20 940 M 180 900 Q 300 840 360 920 M 180 900 Q 140 790 60 780 M 180 900 Q 250 790 330 800" fill="none" stroke="#3E8A4A" strokeWidth={26} strokeLinecap="round" />
  </g>
);

export const Decor: React.FC<{ name: string }> = ({ name }) => {
  switch (name) {
    case "street":
      return <Street />;
    case "bedroom":
      return <Bedroom />;
    case "office":
      return <Office />;
    case "bank":
      return <Bank />;
    case "beach":
      return <Beach />;
    default:
      return <Kitchen theme={T} />;
  }
};
