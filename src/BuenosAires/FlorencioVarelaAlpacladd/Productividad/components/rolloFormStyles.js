import { colors, typography } from "../../../../styles/alpacladdFvDesignTokens";

export const primaryBtnSx = {
  background: "linear-gradient(145deg, #2c4356, #1e2c3a)",
  fontFamily: "Poppins",
  fontWeight: 600,
  textTransform: "none",
  borderRadius: "10px",
  boxShadow: "none",
  minHeight: 48,
  "&:hover": { background: "#1A4862" },
};

export const dangerBtnSx = {
  ...primaryBtnSx,
  background: "#8d2f2f",
  "&:hover": { background: "#6e2424" },
};

export const fieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "10px",
    fontFamily: typography.fontFamily,
    backgroundColor: "#fff",
    "& fieldset": { borderColor: "rgba(15, 23, 42, 0.18)" },
    "&:hover fieldset": { borderColor: colors.brand },
    "&.Mui-focused fieldset": { borderColor: colors.brand, borderWidth: "1.5px" },
  },
  "& .MuiInputLabel-root": {
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
    "&.Mui-focused": { color: colors.brand },
  },
};

export const dialogPaperSx = {
  borderRadius: "12px",
  overflow: "hidden",
};

export const dialogTitleSx = {
  background: "linear-gradient(145deg, #2c4356, #1e2c3a)",
  color: "#fff",
  fontFamily: "Poppins",
  fontWeight: 700,
  display: "flex",
  alignItems: "center",
  gap: 1,
};
