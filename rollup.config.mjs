import typescript from "@rollup/plugin-typescript";
import nodeResolve from "@rollup/plugin-node-resolve";

export default {
  input: "src/plugin.ts",
  output: {
    file: "com.jamesplourde.displayfusion.sdPlugin/bin/plugin.js",
    format: "cjs",
    sourcemap: true
  },
  plugins: [
    nodeResolve(),
    typescript()
  ]
};
