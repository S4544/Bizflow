import nextConfig from "eslint-config-next";

export default [
  ...nextConfig,
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "backups/**",
      "storage/**",
      "out/**",
      "*.tsbuildinfo",
      "next-env.d.ts",
    ],
  },
];
