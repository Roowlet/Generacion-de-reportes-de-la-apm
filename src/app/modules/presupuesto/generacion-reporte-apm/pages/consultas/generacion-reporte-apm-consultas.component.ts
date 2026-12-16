import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import { CurrentUserService } from '../../../../../core/auth/current-user.service';
import { QueryReportExportEvent, QueryReportPageComponent } from '../../../../../shared/components/query-report-page/query-report-page.component';
import type { BreadcrumbItem } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import type {
  QueryReportColumn,
  QueryReportConfig,
  QueryReportParameterField,
  QueryReportParameters,
  QueryReportResult,
} from '../../../../../shared/types/query-report.types';
import { findProcessPathById } from '../../../../../shared/utils/process-tree.util';
import {
  ANIOS,
  columnasDiplomas,
  ENTIDADES,
  ESTRUCTURAS,
  FILAS_DIPLOMAS,
  FILAS_REPORTE_APM,
  TIPOS_REPORTE,
  TIPO_REPORTE_DETALLADO,
  TIPO_REPORTE_DIPLOMAS,
  VERSIONES,
} from '../../models/reporte-apm-consulta.model';
import { exportarReporteApm } from '../../utils/reporte-apm-export.util';
import { ApmColumnasVisiblesSideNavComponent } from './apm-columnas-visibles-side-nav.component';

const TITULO = 'Consultas y reportes de generación de reportes de la APM';

/** Columnas del «Reporte detallado de la APM»: clasificadores agrupados y la asignación presupuestaria por año. */
const COLUMNAS_DETALLADO: QueryReportColumn[] = [
  { key: 'linea', label: 'Línea', width: 90, fixed: true },
  { key: 'entidadPliego', label: 'Entidad/pliego', group: 'Clasificador institucional', width: 300 },
  { key: 'fuenteFinanciamiento', label: 'Fuente de financiamiento', group: 'Clasificador fuente de financiamiento', width: 230 },
  { key: 'subfuenteFinanciamiento', label: 'Subfuente de financiamiento', group: 'Clasificador fuente de financiamiento', width: 300 },
  { key: 'categoriaGasto', label: 'Categoría del gasto', width: 190 },
  { key: 'generica', label: 'Genérica', group: 'Clasificador objeto del gasto', width: 240 },
  { key: 'anio2027', label: '2027', group: 'Asignación presupuestaria', width: 150 },
  { key: 'anio2028', label: '2028', group: 'Asignación presupuestaria', width: 150 },
  { key: 'anio2029', label: '2029', group: 'Asignación presupuestaria', width: 150 },
];

/** Aviso del reporte de diplomas: están listos y se pueden bajar en un solo archivo (el enlace es de solo presentación). */
const BANNER_DIPLOMAS = {
  title: 'Descarga de diplomas disponible',
  text: 'Se han generado todos los diplomas de la APM en formato PDF. Puedes descargarlos en un solo archivo.',
  linkText: 'Descargar todos los reportes PDF',
};

/** Migas del diseño: Inicio › Procesos presupuesto › Generación de reporte APM (sin el nivel intermedio ni la hoja). */
function migasApm(): BreadcrumbItem[] {
  const path = findProcessPathById('generacion-reporte-apm');
  const inicio: BreadcrumbItem = { label: 'Inicio', href: '/panel' };
  if (path.length === 0) return [inicio];
  return [
    inicio,
    { label: path[0].label, href: '/panel' },
    { label: path[path.length - 1].label, href: '/panel' },
  ];
}

/**
 * «Consultas y reportes de generación de reportes de la APM» (solo rol visualizador de consultas).
 * La pantalla la arma `siaf-query-report-page` desde la configuración: panel de parámetros, resultado con tabla de
 * columnas agrupadas y Exportar. Es solo lectura: no crea ni edita.
 *
 * Parámetros del panel (dependen del perfil y del tipo de reporte):
 * - Tipo de reporte y Año (2027 - 2029) siempre; «Versión» solo la ve el perfil Profesional.
 * - «Estructura» se suma solo con «Reporte detallado de la APM».
 * - «Entidad» (opcional) se suma solo con «Reporte de los diplomas generados de la APM» y solo para el Profesional.
 *
 * Resultado según el tipo aplicado:
 * - Detallado: tabla de columnas agrupadas con la asignación presupuestaria por año.
 * - Diplomas: aviso «Descarga de diplomas disponible» y tabla de documentos PDF (el Profesional ve «Entidad»; la
 *   Entidad no). Las acciones (ver/descargar) y el enlace del aviso son de solo presentación.
 * El botón «Columnas» abre un panel con las columnas marcadas pero deshabilitadas (solo se puede mirar).
 */
@Component({
  selector: 'siaf-generacion-reporte-apm-consultas',
  standalone: true,
  imports: [QueryReportPageComponent, ApmColumnasVisiblesSideNavComponent],
  template: `
    <siaf-query-report-page
      [config]="config()"
      [result]="resultado()"
      [loading]="cargando()"
      (queried)="consultar($event)"
      (exported)="exportar($event)"
      (columnsRequested)="columnasAbierto.set(true)"
    />

    <siaf-apm-columnas-visibles-side-nav
      [open]="columnasAbierto()"
      (closed)="columnasAbierto.set(false)"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GeneracionReporteApmConsultasComponent {
  private readonly currentUser = inject(CurrentUserService);

  readonly resultado = signal<QueryReportResult | null>(null);
  readonly cargando = signal(false);
  readonly columnasAbierto = signal(false);
  /** Tipo de reporte de la última consulta aplicada: decide las columnas y el aviso del resultado. */
  private readonly reporteAplicado = signal('');

  /** El perfil Profesional ve «Versión» y, en diplomas, «Entidad»; el perfil Entidad no. */
  private readonly esProfesional = computed(() => this.currentUser.user().rol?.includes('Profesional') ?? false);

  private readonly esDiplomas = computed(() => this.reporteAplicado() === TIPO_REPORTE_DIPLOMAS);

  private readonly camposParametros = computed<QueryReportParameterField[]>(() => {
    const campos: QueryReportParameterField[] = [
      { key: 'tipoReporte', label: 'Tipo de reporte', type: 'select', required: true, icon: 'description', options: TIPOS_REPORTE },
      { key: 'anio', label: 'Año', type: 'select', required: true, icon: 'calendar_today', options: ANIOS },
    ];
    if (this.esProfesional()) {
      campos.push({ key: 'version', label: 'Versión', type: 'select', required: true, icon: 'layers', options: VERSIONES });
    }
    // Estructura solo con «Reporte detallado de la APM».
    campos.push({
      key: 'estructura',
      label: 'Estructura',
      type: 'select',
      required: true,
      icon: 'account_tree',
      options: ESTRUCTURAS,
      visibleWhen: { field: 'tipoReporte', equals: TIPO_REPORTE_DETALLADO },
    });
    // Entidad (opcional) solo con diplomas y solo para el Profesional (la Entidad ya es su propia entidad).
    if (this.esProfesional()) {
      campos.push({
        key: 'entidad',
        label: 'Entidad',
        type: 'select',
        icon: 'apartment',
        options: ENTIDADES,
        visibleWhen: { field: 'tipoReporte', equals: TIPO_REPORTE_DIPLOMAS },
      });
    }
    return campos;
  });

  /** Columnas según el reporte aplicado: documentos (diplomas) o clasificadores con asignación (detallado). */
  private readonly columnas = computed<QueryReportColumn[]>(() =>
    this.esDiplomas() ? columnasDiplomas(this.esProfesional()) : COLUMNAS_DETALLADO,
  );

  readonly config = computed<QueryReportConfig>(() => ({
    title: TITULO,
    breadcrumbs: migasApm(),
    parameterFields: this.camposParametros(),
    columns: this.columnas(),
    rowKey: this.esDiplomas() ? 'codigo' : 'linea',
    resultTitle: 'Resultado de reporte',
    tableLabel: this.esDiplomas() ? 'Diplomas generados de la APM' : 'Resultado del reporte de la APM',
    presetFilters: [{ key: 'proceso', label: 'Proceso', options: [{ label: 'APM', value: 'APM' }] }],
    // Se exporta a Excel o PDF (sin CSV).
    exportFormats: ['excel', 'pdf'],
    // En diplomas, aviso de descarga sobre la tabla (el enlace es de solo presentación).
    resultBanner: this.esDiplomas() ? BANNER_DIPLOMAS : undefined,
    // Con `charts`, el encabezado del resultado suma el selector de vista (como el diseño); `selectorReadonly` deja el
    // ícono de gráficas visible pero no clickeable: la vista de gráficas todavía no aplica.
    charts: {
      selectorReadonly: true,
      kpis: [
        { title: 'Asignación 2027', column: 'anio2027', aggregate: 'sum', prefix: 'S/ ', icon: 'account_balance_wallet' },
        { title: 'Asignación 2028', column: 'anio2028', aggregate: 'sum', prefix: 'S/ ', icon: 'account_balance_wallet' },
        { title: 'Asignación 2029', column: 'anio2029', aggregate: 'sum', prefix: 'S/ ', icon: 'account_balance_wallet' },
      ],
      charts: [
        {
          title: 'Asignación 2027 por genérica',
          type: 'bar',
          groupBy: 'generica',
          column: 'anio2027',
          aggregate: 'sum',
          seriesName: 'Asignación 2027',
          categoryLabel: 'Genérica',
        },
      ],
    },
    emptyTitle: 'Aún no se encontraron resultados',
    emptyDescription: 'Ingrese los parámetros de consulta para visualizar la información disponible.',
  }));

  /** Consulta simulada: según el tipo de reporte, documentos de diplomas o filas del reporte detallado (sin resumen). */
  consultar(parametros: QueryReportParameters): void {
    this.cargando.set(true);
    const tipo = String(parametros['tipoReporte'] ?? '');
    this.reporteAplicado.set(tipo);
    const filas = tipo === TIPO_REPORTE_DIPLOMAS ? FILAS_DIPLOMAS : FILAS_REPORTE_APM;
    this.resultado.set({ rows: filas, summary: null });
    this.cargando.set(false);
  }

  exportar(evento: QueryReportExportEvent): void {
    const campos = this.config().parameterFields;
    const etiqueta = (valores: readonly { label: string; value: string }[] | undefined, v: string): string =>
      valores?.find((o) => o.value === v)?.label ?? v;
    // Condiciones de búsqueda = parámetros aplicados, con su valor legible.
    const condiciones = campos
      .filter((campo) => !!evento.parameters[campo.key])
      .map((campo) => ({ label: campo.label, value: etiqueta(campo.options, String(evento.parameters[campo.key])) }));
    const tipoInforme = evento.parameters['tipoReporte'] === TIPO_REPORTE_DETALLADO ? 'Detallado' : 'Diplomas generados';
    // La columna de acciones es solo de presentación: no va al archivo.
    const columnas = this.config().columns.filter((c) => c.kind !== 'actions');

    void exportarReporteApm(evento.format, columnas, evento.rows, { tipoInforme, condiciones });
  }
}
