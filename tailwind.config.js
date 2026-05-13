const mystTheme = require("@myst-theme/styles");

module.exports = {
  darkMode: "class",
  content: [
    ...mystTheme.content,

    // Look to the actual packages too works in development
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: mystTheme.themeExtensions,
  },
  plugins: [require("@tailwindcss/typography")],
  safelist: mystTheme.safeList,
};
