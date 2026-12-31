// The type checker, not the model, is the authority on prop names.
import type { ComponentProps } from "react";
import type * as Local from "@ui-guardian/demo-ui";
import type * as Ant from "antd";
export type Contracts = {
  "demo:Modal": ComponentProps<typeof Local.Modal>;
  "demo:Flex": ComponentProps<typeof Local.Flex>;
  "demo:Grid": ComponentProps<typeof Local.Grid>;
  "demo:Button": ComponentProps<typeof Local.Button>;
  "demo:Label": ComponentProps<typeof Local.Label>;
  "demo:Stepper": ComponentProps<typeof Local.Stepper>;
  "demo:ChoiceGroup": ComponentProps<typeof Local.ChoiceGroup>;
  "demo:MultiChoice": ComponentProps<typeof Local.MultiChoice>;
  "antd:Modal": Ant.ModalProps;
  "antd:Flex": Ant.FlexProps;
  "antd:Row": Ant.RowProps;
  "antd:Col": Ant.ColProps;
  "antd:Button": Ant.ButtonProps;
  "antd:Typography.Text": ComponentProps<typeof Ant.Typography.Text>;
  "antd:InputNumber": Ant.InputNumberProps<number>;
  "antd:Radio.Group": Ant.RadioGroupProps;
  "antd:Checkbox.Group": ComponentProps<typeof Ant.Checkbox.Group>;
};
