import { orderableDocumentListDeskItem } from "@sanity/orderable-document-list";
import { BasketIcon } from "@sanity/icons/Basket";
import { ClipboardIcon } from "@sanity/icons/Clipboard";
import { ComposeIcon } from "@sanity/icons/Compose";
import { DocumentsIcon } from "@sanity/icons/Documents";
import { HomeIcon } from "@sanity/icons/Home";
import { InfoOutlineIcon } from "@sanity/icons/InfoOutline";
import { LockIcon } from "@sanity/icons/Lock";
import { PackageIcon } from "@sanity/icons/Package";
import { TagIcon } from "@sanity/icons/Tag";
import { TrolleyIcon } from "@sanity/icons/Trolley";
import { UserIcon } from "@sanity/icons/User";
import type { StructureResolver } from "sanity/structure";

/** Páginas de la web: cada una, un documento fijo (no se crean ni se borran). */
export const PAGES = [
  { id: "home", type: "homePage", title: "Home", icon: HomeIcon },
  { id: "tienda", type: "shopPage", title: "Tienda", icon: BasketIcon },
  { id: "encargos", type: "encargosPage", title: "Encargos", icon: ComposeIcon },
  { id: "sobre-mi", type: "aboutPage", title: "Sobre mí", icon: UserIcon },
  { id: "page-aviso-legal", type: "page", title: "Aviso legal", icon: InfoOutlineIcon },
  { id: "page-politica-de-cookies", type: "page", title: "Política de cookies", icon: LockIcon },
  { id: "page-terminos-y-condiciones", type: "page", title: "Términos y condiciones", icon: ClipboardIcon },
];

/** Menú del Studio: productos, las páginas una a una y los métodos de envío. */
export const structure: StructureResolver = (S, context) =>
  S.list()
    .title("Cousas")
    .items([
      // Productos, en el orden de la tienda (se ordenan arrastrando).
      orderableDocumentListDeskItem({ type: "product", title: "Productos", icon: PackageIcon, S, context }),
      S.documentTypeListItem("category").title("Categorías").icon(TagIcon),
      S.divider(),
      S.listItem()
        .title("Páginas")
        .icon(DocumentsIcon)
        .child(
          S.list()
            .title("Páginas")
            .items(
              PAGES.map((p) =>
                S.listItem().id(p.id).title(p.title).icon(p.icon).schemaType(p.type).child(S.document().schemaType(p.type).documentId(p.id).title(p.title)),
              ),
            ),
        ),
      S.divider(),
      S.listItem()
        .title("Métodos de envío")
        .icon(TrolleyIcon)
        .schemaType("shipping")
        .child(S.document().schemaType("shipping").documentId("shipping").title("Métodos de envío")),
    ]);
