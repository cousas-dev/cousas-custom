import { useDocumentOperation, type DocumentActionComponent } from "sanity";

/**
 * Rutas de las fotos (o archivos) vacías de un documento: las que se quedan en una lista cuando se
 * pulsa «Añadir elemento» y al final no se elige ninguna foto (p. ej. en «Galería» o en las fotos de
 * un color). Formato de Sanity: images[_key=="abc"], variants[_key=="x"].images[_key=="y"]…
 */
function emptyMediaPaths(value: unknown, path = ""): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((item) => {
      if (!item || typeof item !== "object" || !("_key" in item)) return [];
      const p = `${path}[_key=="${String(item._key)}"]`;
      if ((item._type === "image" || item._type === "file") && !item.asset) return [p];
      return emptyMediaPaths(item, p);
    });
  }
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) => (k.startsWith("_") ? [] : emptyMediaPaths(v, path ? `${path}.${k}` : k)));
  }
  return [];
}

/**
 * «Publicar» que antes quita las fotos vacías de las listas: así no hay que borrarlas a mano. Lo
 * demás, igual que el «Publicar» de Sanity (sanity.config.ts → document.actions).
 */
export function withCleanPublish(original: DocumentActionComponent): DocumentActionComponent {
  const CleanPublish: DocumentActionComponent = (props) => {
    const action = original(props);
    const { patch } = useDocumentOperation(props.id, props.type);
    if (!action) return action;
    return {
      ...action,
      onHandle: () => {
        const empty = emptyMediaPaths(props.draft);
        if (empty.length) patch.execute([{ unset: empty }]);
        action.onHandle?.();
      },
    };
  };
  CleanPublish.action = original.action;
  CleanPublish.displayName = "CleanPublish";
  return CleanPublish;
}
