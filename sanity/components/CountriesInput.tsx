import { Button, Flex, Stack } from "@sanity/ui";
import { set, unset, type ArrayOfPrimitivesInputProps } from "sanity";
import { EU_UK } from "@/lib/countries";

/**
 * Lista de países del Studio con dos atajos encima: marcar de golpe toda la Unión Europea y Reino
 * Unido (y luego quitar los que no se quieran) o quitarlos todos.
 */
export function CountriesInput(props: ArrayOfPrimitivesInputProps) {
  const { onChange, readOnly, value } = props;
  const current = (value ?? []) as string[];
  return (
    <Stack gap={3}>
      <Flex gap={2} wrap="wrap">
        <Button
          text="Toda la UE + Reino Unido"
          mode="ghost"
          fontSize={1}
          disabled={readOnly}
          onClick={() => onChange(set([...new Set([...current, ...EU_UK])]))}
        />
        <Button text="Quitar todos" mode="ghost" tone="critical" fontSize={1} disabled={readOnly || !current.length} onClick={() => onChange(unset())} />
      </Flex>
      {props.renderDefault(props)}
    </Stack>
  );
}
