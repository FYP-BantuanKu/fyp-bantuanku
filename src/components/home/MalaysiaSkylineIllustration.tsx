import Svg, {
  Circle,
  G,
  Path,
  Rect,
} from "react-native-svg";

type MalaysiaSkylineIllustrationProps = {
  width?: number;
  height?: number;
};

const TOWER_POSITIONS = [43, 82];
const TOWER_LEVELS = [43, 52, 61, 70, 79, 88, 97];

export default function MalaysiaSkylineIllustration({
    width = 110,
    height = 100
}: MalaysiaSkylineIllustrationProps) {
  return (
      <Svg
          width={width}
          height={height}
          viewBox="0 0 140 115"
          accessible={false}
      >
        {/* Sun */}
        <Circle
            cx={108}
            cy={25}
            r={16}
            fill="#FFC21C"
            opacity={0.8}
        />

        {/* Ground */}
        <Path
            d="M5 103 H135"
            stroke="#B7C9E6"
            strokeWidth={2}
            strokeLinecap="round"
        />

        {/* Background buildings */}
        <Rect
            x={7}
            y={75}
            width={23}
            height={28}
            rx={2}
            fill="#DCE8FA"
        />

        <Rect
            x={112}
            y={66}
            width={20}
            height={37}
            rx={2}
            fill="#DCE8FA"
        />

        {/* Twin towers */}
        {TOWER_POSITIONS.map((x) => (
            <G key={x}>
              <Path
                  d={`M${x + 9} 6 V18`}
                  stroke="#0352CE"
                  strokeWidth={2}
              />

              <Rect
                  x={x + 5}
                  y={18}
                  width={8}
                  height={12}
                  rx={1}
                  fill="#0878EA"
              />

              <Path
                  d={`M${x} 42 L${x + 3} 30 H${x + 15} L${x + 18} 42 V103 H${x} Z`}
                  fill="#0352CE"
              />

              {TOWER_LEVELS.map((y) => (
                  <Path
                      key={y}
                      d={`M${x + 1} ${y} H${x + 17}`}
                      stroke="#A5CAFF"
                      strokeWidth={2}
                  />
              ))}
            </G>
        ))}

        {/* Skybridge */}
        <Rect
            x={61}
            y={63}
            width={21}
            height={6}
            fill="#0878EA"
        />

        {/* Foreground buildings */}
        <Rect
            x={24}
            y={87}
            width={14}
            height={16}
            rx={1}
            fill="#9DBCE9"
        />

        <Rect
            x={103}
            y={82}
            width={12}
            height={21}
            rx={1}
            fill="#9DBCE9"
        />
      </Svg>
  );
}
