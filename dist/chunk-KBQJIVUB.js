import * as React from 'react';

// src/lib/picker-draft.ts
function usePickerDraft(committed, commit, setCommitted, onOpen) {
  const [open, setOpen] = React.useState(false);
  const [draft, setDraftState] = React.useState(committed);
  const onOpenChange = (next) => {
    if (next) {
      setDraftState(committed);
      onOpen?.(committed);
    }
    setOpen(next);
  };
  const setDraft = (next) => {
    setDraftState(next);
    if (commit === "instant") setCommitted(next);
  };
  return {
    open,
    draft,
    setDraft,
    onOpenChange,
    apply: () => {
      setCommitted(draft);
      setOpen(false);
    },
    close: () => setOpen(false)
  };
}

export { usePickerDraft };
//# sourceMappingURL=chunk-KBQJIVUB.js.map
//# sourceMappingURL=chunk-KBQJIVUB.js.map