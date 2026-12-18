import type { ColorValue } from "react-native";
import Svg, { Path } from "react-native-svg";

const paths = {
  home: "M3 10 12 3 21 10V21H15V14H9V21H3Z",
  library: "M3 5Q7 3 12 6Q17 3 21 5V20Q17 18 12 21Q7 18 3 20ZM12 6V21",
  games:
    "M8 6H16Q20 6 21 12L22 17Q22 22 16 17H8Q2 22 2 17L3 12Q4 6 8 6ZM6 11.5H10M8 9.5V13.5M15 12.5H15.2M17 10.5H17.2",
  profile: "M16 8A4 4 0 1 1 8 8A4 4 0 1 1 16 8ZM4 21C4 12 20 12 20 21",
  pulse: "M2 12H7L10 4 14 20 17 12H22",
  next: "M9 6 15 12 9 18",
  back: "M20 12H4M11 5 4 12 11 19",
  check: "M4 12 10 18 20 6",
  warning: "M12 4V14M12 19V20",
};

export type IconName = keyof typeof paths;

export function Icon({
  name,
  color,
  size = 24,
}: {
  name: IconName;
  color: ColorValue;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={paths[name]}
        stroke={color}
        fill="none"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}
