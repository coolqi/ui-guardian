import type { Contracts } from "./contracts";
export type ID = keyof Contracts;
// A curated subset, not an exhaustive list of all props.
export const fields = {
  "demo:Modal": [
    "title",
    "open",
    "children",
    "onConfirm",
    "onCancel",
    "danger",
    "confirmText",
    "cancelText",
  ],
  "demo:Button": ["children", "tone", "disabled", "type", "onClick"],
  "demo:Stepper": ["value", "min", "max", "label", "onChange"],
  "demo:ChoiceGroup": ["label", "value", "options", "onChange"],
  "demo:MultiChoice": ["label", "value", "options", "onChange"],
  "demo:Flex": ["align", "justify", "gap", "vertical", "wrap", "children"],
  "demo:Grid": ["columns", "gap", "children"],
  "demo:Label": ["tone", "children"],
  "antd:Modal": [
    "open",
    "title",
    "onOk",
    "onCancel",
    "okText",
    "cancelText",
    "footer",
    "children",
  ],
  "antd:Button": [
    "type",
    "htmlType",
    "danger",
    "disabled",
    "onClick",
    "children",
  ],
  "antd:InputNumber": ["value", "min", "max", "step", "precision", "onChange"],
  "antd:Radio.Group": ["value", "options", "onChange"],
  "antd:Checkbox.Group": ["value", "options", "onChange"],
  "antd:Flex": ["align", "justify", "gap", "vertical", "wrap", "children"],
  "antd:Row": ["gutter", "justify", "align", "children"],
  "antd:Col": ["span", "children"],
  "antd:Typography.Text": ["type", "strong", "children"],
} satisfies { [K in ID]: Array<keyof Contracts[K]> };
export type Task = {
  keywords: string[];
  demo: ID[];
  antd: ID[];
  gap?: string;
  hint: string;
};
export const tasks: Record<string, Task> = {
  dialog: {
    keywords: [
      "modal",
      "dialog",
      "popup",
      "confirm",
      "弹窗",
      "确认框",
      "对话框",
    ],
    demo: ["demo:Modal"],
    antd: ["antd:Modal"],
    hint: "Reuse built-in confirmation actions. Do not implement an overlay.",
  },
  toolbar: {
    keywords: [
      "toolbar",
      "flex",
      "auto-layout",
      "auto layout",
      "action bar",
      "工具栏",
      "操作栏",
      "横向",
      "纵向",
    ],
    demo: ["demo:Flex"],
    antd: ["antd:Flex"],
    hint: "Use one-dimensional alignment and spacing for the action bar.",
  },
  matrix: {
    keywords: ["grid", "matrix", "columns", "网格", "矩阵", "等宽"],
    demo: ["demo:Grid"],
    antd: ["antd:Row", "antd:Col"],
    hint: "Use equal columns. Ant uses a Row with Col children.",
  },
  action: {
    keywords: ["button", "按钮"],
    demo: ["demo:Button"],
    antd: ["antd:Button"],
    hint: "Check button type and event semantics in the selected library.",
  },
  text: {
    keywords: ["label", "typography", "文本", "文案"],
    demo: ["demo:Label"],
    antd: ["antd:Typography.Text"],
    hint: "Express secondary or highlighted text with a semantic component.",
  },
  quantity: {
    keywords: ["quantity", "stepper", "数量", "计数器"],
    demo: ["demo:Stepper"],
    antd: ["antd:InputNumber"],
    hint: "Whole units only; enforce bounds in the consumer.",
  },
  decimal: {
    keywords: [
      "decimal",
      "fractional",
      "weight",
      "kg",
      "小数",
      "称重",
      "公斤",
      "步长",
    ],
    demo: [],
    antd: ["antd:InputNumber"],
    gap: "demo:Stepper only accepts safe integers, advances by one and has no step prop. No other demo numeric input.",
    hint: "Set step and precision explicitly. Handle null before saving.",
  },
  single: {
    keywords: ["single choice", "size", "radio", "单选", "规格"],
    demo: ["demo:ChoiceGroup"],
    antd: ["antd:Radio.Group"],
    hint: "Select one option. Check the callback type before binding state.",
  },
  multiple: {
    keywords: ["extras", "multi choice", "checkbox", "加料", "多选"],
    demo: ["demo:MultiChoice"],
    antd: ["antd:Checkbox.Group"],
    hint: "Keep selected extras as a collection.",
  },
};
