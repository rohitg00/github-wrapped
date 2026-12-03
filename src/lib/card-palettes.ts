export type Palette = {
  name: string;
  ground: string;
  text: string;
  muted: string;
  tile: string;
  accent: string;
  onAccent: string;
  ramp: [string, string, string, string, string];
};

export const palettes: Palette[] = [
  {
    name: "Greens", ground: "#0b1710", text: "#f3f7f1", muted: "#a9c0b0", tile: "#17291e",
    accent: "#3fcf6a", onAccent: "#07130b",
    ramp: ["#1f3427", "#216e39", "#30a14e", "#40c463", "#9be9a8"],
  },
  {
    name: "Paper", ground: "#f5f2e9", text: "#14231a", muted: "#4c5a50", tile: "#e7e4d7",
    accent: "#14532d", onAccent: "#f5f2e9",
    ramp: ["#dcd9ca", "#a3cfaa", "#5aa86d", "#2a7842", "#0d4021"],
  },
  {
    name: "Blue", ground: "#12309a", text: "#ffffff", muted: "#c8d4fc", tile: "#1c40b8",
    accent: "#bfd1ff", onAccent: "#0b1f66",
    ramp: ["#2449c4", "#4d72e2", "#7f9df3", "#b0c4fb", "#eef3ff"],
  },
  {
    name: "Coral", ground: "#ff7d5c", text: "#2a0d08", muted: "#561607", tile: "#ff9b80",
    accent: "#2a0d08", onAccent: "#ffe3da",
    ramp: ["#ea6546", "#c4462c", "#962d1a", "#621809", "#2a0803"],
  },
  {
    name: "Violet", ground: "#23113f", text: "#f7f1ff", muted: "#c6b5e2", tile: "#351f5b",
    accent: "#c9a8ff", onAccent: "#23113f",
    ramp: ["#3f296a", "#6b4aa8", "#9069d3", "#b898f0", "#e8dbff"],
  },
];
