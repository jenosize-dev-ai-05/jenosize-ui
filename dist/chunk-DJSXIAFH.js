import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import * as React from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';

// src/components/file-trigger/FileTrigger.tsx
function TriggerElement({ render, ...props }) {
  return useRender({ defaultTagName: "button", render, props });
}
function FileTrigger(props) {
  const { render, accept, multiple = false, defaultCamera, acceptDirectory = false, onFilesChange, name, children, type = "button", ...rest } = props;
  const inputRef = React.useRef(null);
  const open = React.useCallback(() => {
    const node = inputRef.current;
    if (!node) return;
    const previous = node.files;
    const restore = () => {
      if (node.files?.length || !previous?.length) return;
      const dt = new DataTransfer();
      for (const file of previous) dt.items.add(file);
      node.files = dt.files;
    };
    node.addEventListener(
      "cancel",
      () => {
        try {
          restore();
        } catch {
        }
      },
      { once: true }
    );
    if (node.value) node.value = "";
    node.click();
  }, []);
  const input = /* @__PURE__ */ jsx(
    "input",
    {
      ref: inputRef,
      type: "file",
      name,
      className: "hidden",
      tabIndex: -1,
      "aria-hidden": "true",
      accept,
      multiple,
      capture: defaultCamera,
      onChange: (e) => onFilesChange?.(e.target.files ? [...e.target.files] : []),
      ...acceptDirectory ? { webkitdirectory: "" } : void 0
    }
  );
  if (typeof children === "function") {
    return /* @__PURE__ */ jsxs(Fragment, { children: [
      children({ open }),
      input
    ] });
  }
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(TriggerElement, { render, ...mergeProps({ type, onClick: open, children }, rest) }),
    input
  ] });
}

export { FileTrigger };
//# sourceMappingURL=chunk-DJSXIAFH.js.map
//# sourceMappingURL=chunk-DJSXIAFH.js.map