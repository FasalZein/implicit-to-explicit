# Pictures

Each machine gets two pictures, with different jobs. The ledger says which is which.

- **The machine**, drawn from an XState config. It shows every state and every step, with the check and the effects on each step.
- **The bug paths**, drawn by `/statechart` from the model. It shows where a rule breaks.

## Write the config from the table

Write `state-machines/<machine>/<machine>.machine.json`, an XState config, cell by cell:

- a state for each row, with the product's label as its `description`;
- the tag `no meaning` on each combination that the code does not mean to have;
- a transition for each cell that holds a next state, with the check as its `guard` and each effect as an entry of `actions`, in the product's words;
- an `actions` entry `unspecified: <lead>` on each transition from an `unspecified` cell. The picture shows action names, and it does not show a transition's `description`;
- no transition for a `refused` cell;
- `"type": "final"` on each end state that has no step out in the table. An end state that the code still lets events change keeps its steps and gets no final mark.

The config and the TLA+ model come from the same table. When a cell changes, change both.

## Draw it

```sh
npx --yes statelyai@0.23.2 render state-machines/order/order.machine.json -o state-machines/order/order.svg
```

The command draws on this machine, with no account and no network. Put the picture in the ledger as an image link.

After a machine in JavaScript or TypeScript is explicit, draw the picture from the source file of the XState machine with the same command, so that the picture is the code. Then delete the `.machine.json` file: the source file has taken its place.
