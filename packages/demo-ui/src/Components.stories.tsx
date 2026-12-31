import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Button,
  Modal,
  Label,
  Flex,
  Grid,
  Stepper,
  ChoiceGroup,
  MultiChoice,
} from "./index";
export default { title: "Demo UI/Components" } satisfies Meta;
type Story = StoryObj;
export const Buttons: Story = {
  name: "Button",
  render: () => (
    <Flex wrap>
      {(["outline", "text", "primary", "danger"] as const).map((tone) => (
        <Button key={tone} tone={tone}>
          {tone}
        </Button>
      ))}
      <Button disabled>Disabled</Button>
    </Flex>
  ),
};
export const Labels: Story = {
  name: "Label",
  render: () => (
    <Flex>
      <Label>Default</Label>
      <Label tone="muted">Description</Label>
      <Label tone="accent">Featured</Label>
    </Flex>
  ),
};
export const Toolbar: Story = {
  name: "Flex",
  render: () => (
    <Flex justify="space-between" wrap>
      <Label>Order #1024</Label>
      <Flex>
        <Button>Cancel</Button>
        <Button tone="primary">Confirm</Button>
      </Flex>
    </Flex>
  ),
};
export const Matrix: Story = {
  name: "Grid",
  render: () => (
    <Grid columns={3}>
      {["One", "Two", "Three", "Four", "Five", "Six"].map((x) => (
        <Button key={x}>{x}</Button>
      ))}
    </Grid>
  ),
};
export const Quantity: Story = {
  name: "Stepper",
  render: function QuantityStory() {
    const [n, set] = useState(1);
    return <Stepper value={n} onChange={set} max={5} />;
  },
};
export const Single: Story = {
  name: "ChoiceGroup",
  render: function SingleStory() {
    const [x, set] = useState("Small");
    return (
      <ChoiceGroup
        label="Size"
        options={["Small", "Medium", "Large"]}
        value={x}
        onChange={set}
      />
    );
  },
};
export const Multiple: Story = {
  name: "MultiChoice",
  render: function MultipleStory() {
    const [x, set] = useState<string[]>([]);
    return (
      <MultiChoice
        label="Extras"
        options={["Oat milk", "Vanilla"]}
        value={x}
        onChange={set}
      />
    );
  },
};
export const Confirm: Story = {
  name: "Modal",
  render: function ModalStory() {
    const [open, set] = useState(false);
    return (
      <>
        <Button onClick={() => set(true)}>Open confirmation</Button>
        <Modal
          title="Remove item?"
          open={open}
          onCancel={() => set(false)}
          onConfirm={() => set(false)}
          danger
          confirmText="Remove"
        >
          This removes the item from your order.
        </Modal>
      </>
    );
  },
};
