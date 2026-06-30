# Archetype → Base UI primitive → exemplar

Pick the archetype, pass `--primitive` to the generator, and copy the matching
exemplar's structure.

| Archetype    | When                                | Base UI primitive                           | Exemplar                                         | `--archetype`                   |
| ------------ | ----------------------------------- | ------------------------------------------- | ------------------------------------------------ | ------------------------------- |
| **pure**     | no behavior, purely presentational  | none (styled `<span>`/`<div>`)              | `src/components/badge/Badge.tsx`                 | `pure`                          |
| **render**   | polymorphic action element          | `useRender` over a native tag               | `src/components/button/Button.tsx`               | `render`                        |
| **field**    | labelled form control with validity | native input + `@base-ui/react/field`       | `src/components/input/Input.tsx`                 | (use `render` stub, then adapt) |
| **compound** | Root + parts, shared geometry       | Base UI `Root`/parts + internal `shared.ts` | `src/components/avatar/Avatar.tsx` + `shared.ts` | (use `pure` stub, then adapt)   |

Primitive matrix (from `docs/README.md`): button=`useRender`; input/textarea=`Field`;
select=`Select`; combobox=`Combobox`; checkbox=`Checkbox`; radio=`RadioGroup`;
switch=`Switch`; badge=none; avatar=`Avatar`; tooltip=`Tooltip`; dialog=`Dialog`;
dropdown-menu=`Menu`; command=`cmdk`+`Dialog`; tabs=`Tabs`; toast=`Toast`/Sonner.

The generator only ships **pure** and **render** stubs today. For **field** and
**compound**, scaffold the closest stub then adapt to the exemplar (Input.tsx /
Avatar.tsx). Validity follows the `Field` contract: `invalid?: boolean`, `error?: string`
(truthy `error` implies invalid), message via `Field.Error`, hint hidden while error shows.
