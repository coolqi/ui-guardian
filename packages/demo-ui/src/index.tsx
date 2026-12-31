import {
  useId,
  useRef,
  useEffect,
  type ReactNode,
  type ButtonHTMLAttributes,
} from "react";
type Container = { children: ReactNode; gap?: number };
export function Flex({
  children,
  vertical = false,
  gap = 12,
  align = "center",
  justify = "start",
  wrap = false,
}: Container & {
  vertical?: boolean;
  align?: "start" | "center" | "end" | "stretch";
  justify?: "start" | "center" | "end" | "space-between";
  wrap?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: vertical ? "column" : "row",
        gap,
        alignItems: align,
        justifyContent: justify,
        flexWrap: wrap ? "wrap" : "nowrap",
      }}
    >
      {children}
    </div>
  );
}
export function Grid({
  children,
  columns = 2,
  gap = 12,
}: Container & { columns?: number }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(" + columns + ", minmax(0, 1fr))",
        gap,
      }}
    >
      {children}
    </div>
  );
}
export function Button({
  tone = "outline",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "primary" | "outline" | "text" | "danger";
}) {
  return (
    <button
      {...props}
      type={type}
      className={"ug-button " + tone + " " + className}
    />
  );
}
export function Label({
  children,
  tone = "default",
}: {
  children: ReactNode;
  tone?: "default" | "muted" | "accent";
}) {
  return <span className={"ug-label " + tone}>{children}</span>;
}
export function Stepper({
  value,
  onChange,
  min = 1,
  max = 99,
  label = "Quantity",
}: {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  label?: string;
}) {
  if (
    ![value, min, max].every(Number.isSafeInteger) ||
    value < min ||
    value > max
  )
    throw new RangeError("Expected min ≤ value ≤ max (integers)");
  return (
    <div className="ug-step" role="group" aria-label={label}>
      <Button
        tone="text"
        aria-label={"Decrease " + label}
        disabled={value === min}
        onClick={() => onChange(value - 1)}
      >
        −
      </Button>
      <b>{value}</b>
      <Button
        tone="text"
        aria-label={"Increase " + label}
        disabled={value === max}
        onClick={() => onChange(value + 1)}
      >
        +
      </Button>
    </div>
  );
}
type Choices = { label: string; options: readonly string[] };
export function ChoiceGroup({
  label,
  options,
  value,
  onChange,
}: Choices & { value: string; onChange: (next: string) => void }) {
  const name = useId();
  return (
    <fieldset className="ug-group">
      <legend>{label}</legend>
      <Grid columns={Math.min(3, options.length) || 1} gap={8}>
        {options.map((x) => (
          <label key={x}>
            <input
              name={name}
              type="radio"
              checked={value === x}
              onChange={() => onChange(x)}
            />
            {x}
          </label>
        ))}
      </Grid>
    </fieldset>
  );
}
export function MultiChoice({
  label,
  options,
  value,
  onChange,
}: Choices & { value: readonly string[]; onChange: (next: string[]) => void }) {
  return (
    <fieldset className="ug-group">
      <legend>{label}</legend>
      <Grid gap={8}>
        {options.map((x) => (
          <label key={x}>
            <input
              type="checkbox"
              checked={value.includes(x)}
              onChange={(e) =>
                onChange(
                  e.target.checked
                    ? [...value, x]
                    : value.filter((v) => v !== x),
                )
              }
            />
            {x}
          </label>
        ))}
      </Grid>
    </fieldset>
  );
}
export function Modal({
  title,
  open,
  children,
  onCancel,
  onConfirm,
  cancelText = "Cancel",
  confirmText = "Confirm",
  danger = false,
}: {
  title: string;
  open: boolean;
  children: ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
  cancelText?: string;
  confirmText?: string;
  danger?: boolean;
}) {
  const id = useId(),
    ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (open) el.showModal();
    return () => el.close();
  }, [open]);
  return (
    <dialog
      className="ug-dialog"
      aria-labelledby={id}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
    >
      <h2 id={id}>{title}</h2>
      {children}
      <footer>
        <Flex justify="end">
          <Button onClick={onCancel}>{cancelText}</Button>
          <Button tone={danger ? "danger" : "primary"} onClick={onConfirm}>
            {confirmText}
          </Button>
        </Flex>
      </footer>
    </dialog>
  );
}
