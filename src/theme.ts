import { createContext, useContext } from "react";

export const light = {
  bg: "#F4F6F3",
  card: "#ffffff",
  ink: "#112922",
  muted: "#586962",
  line: "#dce5df",
  brand: "#087451",
  soft: "#e1f5e9",
  starterBg: "#ECFDF3",
  starterFg: "#087F56",
  starterBorder: "#A7E8C4",
  benchBg: "#FFF1F1",
  benchFg: "#B42318",
  benchBorder: "#FECDCA",
  dark: false,
};
export const night = {
  bg: "#0c1512",
  card: "#17251f",
  ink: "#f4faf6",
  muted: "#adbbb5",
  line: "#32473e",
  brand: "#6ee7b7",
  soft: "#204736",
  starterBg: "#102D20",
  starterFg: "#6EE7B7",
  starterBorder: "#245D42",
  benchBg: "#321B1D",
  benchFg: "#FDA29B",
  benchBorder: "#71363B",
  dark: true,
};
export type ThemeColors = typeof light;
export const Theme = createContext<ThemeColors>(light);
export function useTheme() {
  return useContext(Theme);
}
