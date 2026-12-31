import type { StorybookConfig } from "@storybook/react-vite";
export default {
  framework: "@storybook/react-vite",
  stories: ["../packages/**/*.stories.tsx", "../examples/**/*.stories.tsx"],
} satisfies StorybookConfig;
