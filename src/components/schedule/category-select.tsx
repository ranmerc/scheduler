import { forwardRef } from "react";
import { Select, type SelectProps } from "@mantine/core";
import type { CategoryItem } from "@/db/types";

type CategorySelectProps = Omit<SelectProps, "ref" | "data"> & {
  categories: CategoryItem[];
  value?: string | null;
  onChange?: (value: string | null) => void;
};

function Swatch({ hex }: { hex: string }) {
  return (
    <span
      aria-hidden
      style={{
        width: 20,
        height: 20,
        borderRadius: 6,
        border: "1px solid #424242",
        background: hex,
        display: "inline-block",
        flex: "none",
      }}
    />
  );
}

// Closed category field + dropdown: color chip + label, chevron right.
// Options come from the local database; value is the category id.
const CategorySelect = forwardRef<HTMLInputElement, CategorySelectProps>(function CategorySelect(
  { categories, value, onChange, ...props },
  ref,
) {
  const selected = categories.find((c) => c.id === value) ?? categories[0];

  return (
    <Select
      ref={ref}
      aria-label="Category"
      value={value ?? selected?.id ?? null}
      onChange={onChange}
      allowDeselect={false}
      radius={12}
      leftSection={selected ? <Swatch hex={selected.hex} /> : undefined}
      data={categories.map((c) => ({ value: c.id, label: c.name }))}
      styles={{
        input: {
          background: "#000000",
          border: "1px solid #424242",
          borderRadius: 12,
          color: "#ffffff",
          fontSize: 16,
          lineHeight: 1.4,
          minHeight: 52,
          paddingInlineStart: 46,
        },
        dropdown: {
          background: "#000000",
          border: "1px solid #424242",
          borderRadius: 12,
        },
        option: { color: "#c9c9c9", fontSize: 16 },
      }}
      renderOption={({ option }) => {
        const category = categories.find((c) => c.id === option.value);
        if (!category) return null;
        const isSelected = category.id === selected?.id;
        return (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              width: "100%",
              color: isSelected ? "#ffffff" : "#c9c9c9",
              fontWeight: isSelected ? 600 : 400,
            }}
          >
            <Swatch hex={category.hex} />
            <span style={{ flex: 1 }}>{category.name}</span>
            {isSelected ? (
              <svg
                viewBox="0 0 24 24"
                width={18}
                height={18}
                fill="none"
                style={{ display: "block", flex: "none" }}
                aria-hidden
              >
                <path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z" fill="currentColor" />
              </svg>
            ) : null}
          </div>
        );
      }}
      {...props}
    />
  );
});

export default CategorySelect;
