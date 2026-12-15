/*
 * Arranque de la web, antes de que cargue el JavaScript de Next.js (zoom de los campos en iPhone). Se carga con
 * <script async src="/boot.js"> en app/(site)/layout.tsx, en la página de acceso (app/(gate)/layout.tsx) y en el panel (app/(admin)/layout.tsx): React 19 trata los scripts «async» con src como
 * un recurso más (los lleva al <head> y no los vuelve a pintar), así que no avisa de nada. Un
 * <script> con el código dentro sí hacía avisar a React cada vez que se volvía a pintar el layout.
 */
(function () {
  // 1. Campos de formulario a 13-14 px: en iPhone/iPad, Safari hace zoom al tocarlos (lo hace con
  //    menos de 16 px). Con maximum-scale=1 deja de hacerlo, y en iOS se puede seguir ampliando
  //    con los dedos. Solo en iPhone/iPad: en Android, maximum-scale sí impediría ampliar.
  //    Next.js vuelve a pintar la etiqueta viewport al cambiar de página, así que se vigila y se
  //    vuelve a poner cada vez (si no, el zoom volvía tras navegar). (Como en Tatsmood.)
  var ios =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (ios) {
    var V = "width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover";
    var fix = function () {
      var ms = document.querySelectorAll('meta[name="viewport"]');
      if (!ms.length) {
        var m = document.createElement("meta");
        m.name = "viewport";
        m.content = V;
        document.head.appendChild(m);
        return;
      }
      ms.forEach(function (m) {
        if (m.content !== V) m.content = V;
      });
    };
    fix();
    new MutationObserver(fix).observe(document.head, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["content"],
    });
  }

})();
