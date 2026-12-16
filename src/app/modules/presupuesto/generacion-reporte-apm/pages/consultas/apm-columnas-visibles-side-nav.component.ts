import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

import { ButtonComponent } from '../../../../../shared/ui/button/button.component';
import { IconComponent } from '../../../../../shared/ui/icon/icon.component';
import { FocoDirective } from '../../../../../shared/ui/foco/foco.directive';

/** Una sección del panel: su encabezado (checkbox padre) y, si es grupo, sus columnas hijas. */
interface SeccionColumnas {
  titulo: string;
  hijos?: string[];
}

/**
 * Panel lateral «COLUMNAS VISIBLES» del reporte de la APM (solo lectura).
 *
 * Muestra el árbol de columnas del reporte con todas las casillas MARCADAS y DESHABILITADAS: el rol
 * visualizador de consultas solo puede mirar, no ocultar ni mostrar columnas. «Restablecer» y «Aplicar»
 * solo cierran el panel (no cambian nada). Es un panel del módulo, no del design system: su único uso es
 * esta pantalla de consultas.
 */
@Component({
  selector: 'siaf-apm-columnas-visibles-side-nav',
  standalone: true,
  imports: [ButtonComponent, IconComponent, FocoDirective],
  template: `
    @if (open) {
      <section
        class="fixed inset-0 z-50 bg-black/55 lg:pl-[65px]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="apm-columnas-title"
        (click)="closed.emit()"
      >
        <aside
          class="absolute bottom-0 right-0 top-0 flex w-full max-w-[420px] flex-col overflow-hidden bg-surface shadow-siaf-lg"
          [siafFoco]="open"
          (siafFocoEscape)="closed.emit()"
          (click)="$event.stopPropagation()"
        >
          <header class="flex h-14 shrink-0 items-center gap-siaf-xs px-siaf-xl">
            <h2 id="apm-columnas-title" class="m-0 flex-1 text-base font-bold uppercase tracking-[0.02px] text-text">
              Columnas visibles
            </h2>
            <button
              class="inline-flex size-10 items-center justify-center rounded-siaf-md text-text transition hover:bg-surface-muted active:bg-[var(--sys-color-bg-states-light-pressed)]"
              type="button"
              aria-label="Cerrar"
              (click)="closed.emit()"
            >
              <siaf-icon name="close" [size]="24" />
            </button>
          </header>

          <div class="min-h-0 flex-1 overflow-y-auto bg-[var(--sys-color-bg-surfaces-surface-highest)] px-siaf-xl py-siaf-md">
            <div class="flex flex-col gap-siaf-xs">
              <!-- Todas las casillas van marcadas y deshabilitadas: el rol solo puede ver. -->
              <label class="flex min-h-10 items-center gap-siaf-sm py-siaf-xs text-sm text-text">
                <input class="size-5 accent-[var(--sys-color-bg-states-dark-enabled)]" type="checkbox" checked disabled />
                Seleccionar todas
              </label>

              @for (seccion of secciones; track seccion.titulo) {
                <label class="flex min-h-10 items-center py-siaf-xs text-sm font-bold uppercase text-text">
                  <!-- Chevron (solo decorativo) a la izquierda de los grupos con columnas hijas. -->
                  <span class="flex w-6 shrink-0 items-center justify-center text-text-muted">
                    @if (seccion.hijos?.length) {
                      <siaf-icon name="arrow_drop_down" [size]="20" />
                    }
                  </span>
                  <input class="size-5 accent-[var(--sys-color-bg-states-dark-enabled)]" type="checkbox" checked disabled />
                  <span class="ml-siaf-sm">{{ seccion.titulo }}</span>
                </label>
                @for (hijo of seccion.hijos ?? []; track hijo) {
                  <label class="flex min-h-10 items-center py-siaf-xs text-sm text-text">
                    <span class="w-6 shrink-0"></span>
                    <input class="size-5 accent-[var(--sys-color-bg-states-dark-enabled)]" type="checkbox" checked disabled />
                    <span class="ml-siaf-sm">{{ hijo }}</span>
                  </label>
                }
              }
            </div>
          </div>

          <footer class="flex shrink-0 items-center justify-end gap-siaf-xs px-siaf-md py-siaf-sm">
            <button
              class="inline-flex min-h-10 items-center justify-center rounded-siaf-md border border-[var(--sys-color-border-states-enabled)] px-siaf-md py-siaf-xs text-sm font-medium text-text transition hover:bg-surface-muted active:bg-[var(--sys-color-bg-states-light-pressed)]"
              type="button"
              (click)="closed.emit()"
            >
              Restablecer
            </button>
            <siaf-button variant="primary" size="md" (click)="closed.emit()">Aplicar</siaf-button>
          </footer>
        </aside>
      </section>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApmColumnasVisiblesSideNavComponent {
  @Input() open = false;
  @Output() closed = new EventEmitter<void>();

  /** Columnas del reporte en el orden del diseño; sin `hijos` es una columna suelta. */
  readonly secciones: SeccionColumnas[] = [
    { titulo: 'Línea' },
    { titulo: 'Clasificador institucional', hijos: ['Entidad/pliego'] },
    { titulo: 'Clasificador fuente de financiamiento', hijos: ['Fuente de financiamiento', 'Subfuente de financiamiento'] },
    { titulo: 'Categoría del gasto' },
    { titulo: 'Clasificador objeto del gasto', hijos: ['Genérica'] },
    { titulo: 'Asignación presupuestaria', hijos: ['2027', '2028', '2029'] },
  ];
}
