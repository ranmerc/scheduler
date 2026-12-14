import { forwardRef } from "react";
import { Select, type SelectProps } from "@mantine/core";

// Plain Mantine Select in the system field chrome (black fill, #424242
// border, 12px radius) for non-category option fields (Repeat, Limit, …).
// Ticked selected row matches CategorySelect. Takes SelectProps directly
// (value/onChange/data) so callers do not need a wrapper.
const SelectField = forwardRef<HTMLInputElement, SelectProps>(function SelectField(props, ref) {
  return (
    <Select
      ref={ref}
      allowDeselect={false}
      radius={12}
      styles={{
        input: {
          background: "#000000",
          border: "1px solid #424242",
          borderRadius: 12,
          color: "#ffffff",
          fontSize: 16,
          lineHeight: 1.4,
          minHeight: 52,
          paddingInlineStart: 14,
        },
        dropdown: {
          background: "#000000",
          border: "1px solid #424242",
          borderRadius: 12,
        },
        option: { color: "#c9c9c9", fontSize: 16 },
      }}
      renderOption={({ option }) => (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            width: "100%",
            color: "#ffffff",
          }}
        >
          <span style={{ flex: 1 }}>{option.label}</span>
        </div>
      )}
      {...props}
    />
  );
});

export default SelectField;
