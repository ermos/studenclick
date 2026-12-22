import js from "@eslint/js";
import vue from "eslint-plugin-vue";
import globals from "globals";

export default [
  { ignores: ["dist/**", "release/**"] },
  js.configs.recommended,
  ...vue.configs["flat/vue2-essential"],
  { files: ["electron/**"], languageOptions: { sourceType: "commonjs" } },
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: { "vue/multi-word-component-names": "off", "vue/no-reserved-component-names": "off" }
  }
];
