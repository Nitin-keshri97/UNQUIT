import ts from "typescript-eslint";
export default ts.config(
  { ignores: ["dist/**", "qa-output/**"] },
  ...ts.configs.recommended,
);
