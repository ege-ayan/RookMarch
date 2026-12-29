import { listen } from "./lists.ts";
import { closeOutside } from "./menu.ts";
import { sortable } from "./tables.ts";
import { carryTorch } from "./torch.ts";
import { VIEWERS, watch } from "./viewers.ts";

/** What the pages can do beyond being read. Everything on them is there without it. */
listen();
for (const table of document.querySelectorAll<HTMLTableElement>("table[data-sortable]")) {
  sortable(table);
}
for (const menu of document.querySelectorAll<HTMLDetailsElement>(".bar details")) {
  closeOutside(menu);
}
carryTorch(document.querySelectorAll<HTMLElement>('[data-sky="night"] .opening'));
watch(document.querySelectorAll<HTMLElement>(VIEWERS));
