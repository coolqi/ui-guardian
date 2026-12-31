import { useState } from "react";
import {
  Button,
  Modal,
  Grid,
  Flex,
  Label,
  ChoiceGroup,
  MultiChoice,
  Stepper,
} from "@ui-guardian/demo-ui";
import {
  RotateCcw,
  Check,
  Pencil,
  Trash2,
  Boxes,
  ReceiptText,
  CodeXml,
  Coffee,
  Sandwich,
  CakeSlice,
} from "lucide-react";
import "./order.css";

const catalog = [
  {
    name: "Maple oat latte",
    price: 550,
    icon: Coffee,
    color: "lilac",
    extras: ["Espresso shot", "Vanilla"],
  },
  {
    name: "Garden focaccia",
    price: 925,
    icon: Sandwich,
    color: "sage",
    extras: ["Avocado", "Cheddar"],
  },
  {
    name: "Lemon loaf",
    price: 375,
    icon: CakeSlice,
    color: "sand",
    extras: ["Lemon glaze", "Fresh berries"],
  },
];
type Line = { id: number; size: string; extras: string[]; quantity: number };
const initial: Line[] = catalog.map((_, id) => ({
  id,
  size: "Regular",
  extras: id === 0 ? ["Vanilla"] : [],
  quantity: id === 0 ? 2 : 1,
}));
export const cost = (line: Line) =>
  (catalog[line.id].price +
    (line.size === "Large" ? 150 : 0) +
    line.extras.length * 75) *
  line.quantity;
const money = (n: number) => "$" + (n / 100).toFixed(2);
const sum = (items: Line[]) => items.reduce((v, l) => v + cost(l), 0);
const components = [
  [
    "Modal",
    "Reuse",
    "Use the built-in title, cancel and confirm actions. Escape discards the draft.",
  ],
  [
    "Flex",
    "Compose",
    "Align the order actions and price breakdown without a parallel toolbar.",
  ],
  ["Grid", "Compose", "Arrange size and extra options in equal columns."],
  [
    "Button",
    "Reuse",
    "Use tone and disabled for actions, including destructive confirmations.",
  ],
  [
    "Stepper",
    "Reuse",
    "Enforce whole quantities from 1 to 9. Fractional weights require another control.",
  ],
  ["ChoiceGroup", "Reuse", "One size per item. Use native radio selection."],
  [
    "MultiChoice",
    "Reuse",
    "Allow independent add-ons without a custom checkbox implementation.",
  ],
  [
    "Label",
    "Reuse",
    "Separate secondary descriptions from highlighted values.",
  ],
];
function ItemIcon({ id }: { id: number }) {
  const { icon: Icon, color } = catalog[id];
  return (
    <div className={"tile " + color}>
      <Icon size={31} strokeWidth={1.7} />
    </div>
  );
}
export function OrderEditor() {
  const [items, set] = useState(initial),
    [draft, edit] = useState<Line | null>(null),
    [remove, ask] = useState<Line | null>(null),
    [info, inspect] = useState(0),
    [notice, say] = useState("");
  const commit = (next: Line[], msg: string) => {
    set(next);
    say(msg);
  };
  const selected = draft && catalog[draft.id];
  return (
    <div className="play">
      <main className="bound">
        <div className="kicker">
          <span /> REACT COMPONENT LAB
        </div>
        <h1>Order editor</h1>
        <p className="intro">
          Edit a café order and explore the components behind each interaction.
        </p>
        <div className="layout">
          <section className="panel">
            <div className="panelhead">
              <Flex gap={9}>
                <ReceiptText size={21} />
                <h2>Order #1024</h2>
              </Flex>
              <Button
                tone="text"
                onClick={() => commit(initial, "Original order restored.")}
              >
                <RotateCcw size={15} />
                Reset
              </Button>
            </div>
            {items.map((l) => (
              <div key={l.id} className="item">
                <ItemIcon id={l.id} />
                <div className="desc">
                  <b>{catalog[l.id].name}</b>
                  <small>{[l.size, ...l.extras].join(" · ")}</small>
                  <small>
                    {money(cost(l) / l.quantity)} × {l.quantity}
                  </small>
                </div>
                <b className="price">{money(cost(l))}</b>
                <Flex gap={2}>
                  <Button
                    className="edit"
                    aria-label={"Edit " + catalog[l.id].name}
                    onClick={() => edit(l)}
                  >
                    <Pencil size={15} />
                    Edit
                  </Button>
                  <Button
                    className="delete"
                    tone="text"
                    aria-label={"Remove " + catalog[l.id].name}
                    onClick={() => ask(l)}
                  >
                    <Trash2 size={16} />
                  </Button>
                </Flex>
              </div>
            ))}
            {!items.length && (
              <p className="empty">No items left. Reset to try again.</p>
            )}
            <div className="total">
              <Flex justify="space-between">
                <div>
                  <h2>Total</h2>
                  <Label tone="muted">
                    {items.reduce((v, l) => v + l.quantity, 0)} items · USD
                  </Label>
                </div>
                <strong>{money(sum(items))}</strong>
              </Flex>
            </div>
            <div role="status">
              <Check size={15} />
              {notice || "Local demo · Refresh to restore the order."}
            </div>
          </section>
          <aside className="panel">
            <div className="panelhead">
              <Flex gap={9}>
                <Boxes size={21} />
                <h2>Component map</h2>
              </Flex>
              <span className="count">8</span>
            </div>
            <div className="pad">
              <Grid gap={8}>
                {components.map(([name], i) => (
                  <button
                    className="chip"
                    key={name}
                    aria-pressed={info === i}
                    onClick={() => inspect(i)}
                  >
                    <CodeXml size={15} />
                    {name}
                  </button>
                ))}
              </Grid>
              <div className="explain">
                <Flex justify="space-between">
                  <b>{components[info][0]}</b>
                  <Label tone="accent">{components[info][1]}</Label>
                </Flex>
                <p>{components[info][2]}</p>
              </div>
            </div>
          </aside>
        </div>
        <div className="boundary">
          <b>Business logic</b> Pricing, draft state and saving changes belong
          to the order editor, not the UI library.
        </div>
      </main>
      {draft && selected && (
        <Modal
          open
          title={"Edit " + selected.name}
          onCancel={() => edit(null)}
          confirmText="Save changes"
          onConfirm={() => {
            commit(
              items.map((l) => (l.id === draft.id ? draft : l)),
              selected.name + " updated.",
            );
            edit(null);
          }}
        >
          <Flex vertical align="stretch" gap={20}>
            <ChoiceGroup
              label="Size · Large +$1.50"
              options={["Regular", "Large"]}
              value={draft.size}
              onChange={(size) => edit({ ...draft, size })}
            />
            <MultiChoice
              label="Extras · +$0.75 each"
              options={selected.extras}
              value={draft.extras}
              onChange={(extras) => edit({ ...draft, extras })}
            />
            <Flex justify="space-between">
              <b>Quantity</b>
              <Stepper
                value={draft.quantity}
                max={9}
                onChange={(quantity) => edit({ ...draft, quantity })}
              />
            </Flex>
            <Flex justify="space-between">
              <Label tone="muted">Item total</Label>
              <strong>{money(cost(draft))}</strong>
            </Flex>
          </Flex>
        </Modal>
      )}
      {remove && (
        <Modal
          open
          title="Remove item?"
          danger
          confirmText="Remove"
          onCancel={() => ask(null)}
          onConfirm={() => {
            commit(
              items.filter((l) => l.id !== remove.id),
              "Item removed.",
            );
            ask(null);
          }}
        >
          Remove {catalog[remove.id].name} from this order?
        </Modal>
      )}
    </div>
  );
}
