import type { Source } from "./scan.ts";
export const samples: Source[] = [
  {
    file: "Confirm.tsx",
    content: `export function Confirm({cancel,save}) {
  return <div className="modal-overlay" role="dialog">
    <h2>Remove item?</h2>
    <button onClick={cancel}>Cancel</button>
    <button onClick={save}>Remove</button>
  </div>
}`,
    added: null,
  },
  {
    file: "Actions.tsx",
    content: `export const Actions = () => (
  <div style={{display:"flex", gap:12, justifyContent:"space-between"}}>
    <Button>Back</Button><Button>Save</Button>
  </div>
)`,
    added: null,
  },
  {
    file: "Options.tsx",
    content: `export const Options = () => (
  <div style={{display:"grid",gridTemplateColumns:"repeat(3, 1fr)",gap:8}}>
    {options.map(renderOption)}
  </div>
)`,
    added: null,
  },
  {
    file: "CustomTracks.tsx",
    content: `export const SplitPanel = () => (
  <div style={{display:"grid",gridTemplateColumns:"160px 1fr 2fr"}}>
    <Sidebar/><Items/><Details/>
  </div>
)`,
    added: null,
  },
  {
    file: "OrderEditor.tsx",
    content: `export const OrderEditor = () => <div><Modal><Grid><ChoiceGroup/><Stepper/></Grid></Modal></div>`,
    added: null,
  },
  {
    file: "Existing.tsx",
    content: '<section role="dialog">\n  <p>Updated copy only</p>\n</section>',
    added: new Set([2]),
  },
];
