import type { Meta, StoryObj } from "@storybook/react-vite";
import { OrderEditor } from "./OrderEditor";
export default {
  title: "Examples/Order editor",
  component: OrderEditor,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof OrderEditor>;
export const Interactive: StoryObj<typeof OrderEditor> = {};
