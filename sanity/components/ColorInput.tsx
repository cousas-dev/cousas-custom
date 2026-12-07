import { Box, Flex } from "@sanity/ui";
import { set, unset, type StringInputProps } from "sanity";

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** «#abc» → «#aabbcc» (el selector de color del navegador solo acepta 6 cifras). */
const full = (hex: string) =>
  hex.length === 4 ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`.toLowerCase() : hex.toLowerCase();

/**
 * Campo de color del Studio («Muestra» de cada color de un producto): un cuadro con el color que, al
 * pulsarlo, abre el selector de color del sistema, y al lado el campo de texto de siempre (para pegar
 * un código como #c8b89a). Se sigue guardando el mismo texto, así que la web no cambia.
 */
export function ColorInput(props: StringInputProps) {
  const { value, onChange, readOnly } = props;
  const valid = typeof value === "string" && HEX.test(value);
  return (
    <Flex gap={2} align="center">
      <Box
        as="label"
        title="Elegir color"
        style={{
          position: "relative",
          flex: "none",
          width: 33,
          height: 33,
          borderRadius: 3,
          border: "1px solid var(--card-border-color)",
          background: valid ? value : "repeating-linear-gradient(45deg, #eee 0 4px, #fff 4px 8px)",
          cursor: readOnly ? "default" : "pointer",
          overflow: "hidden",
        }}
      >
        <input
          type="color"
          aria-label="Elegir color"
          disabled={readOnly}
          value={valid ? full(value) : "#c8b89a"}
          onChange={(e) => onChange(e.currentTarget.value ? set(e.currentTarget.value) : unset())}
          style={{ position: "absolute", inset: 0, opacity: 0, width: "100%", height: "100%", cursor: "inherit" }}
        />
      </Box>
      <Box flex={1}>{props.renderDefault(props)}</Box>
    </Flex>
  );
}
