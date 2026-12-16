import type { QueryReportColumn, QueryReportRow } from '../../../../shared/types/query-report.types';
import type { TextFieldOption } from '../../../../shared/ui/text-field/text-field.component';

/**
 * Datos simulados de la pantalla «Consultas y reportes de generación de reportes de la APM».
 * Son de ejemplo: la consulta no viaja al servidor, solo devuelve estas filas para los parámetros elegidos.
 */

/** Opciones de los parámetros de consulta (panel «Parámetros de consulta»). */
export const TIPOS_REPORTE: TextFieldOption[] = [
  { label: 'Reporte detallado de la APM', value: 'detallado' },
  { label: 'Reporte de los diplomas generados de la APM', value: 'diplomas' },
];

/** Valor de «Tipo de reporte» que habilita el campo «Estructura». */
export const TIPO_REPORTE_DETALLADO = 'detallado';

/** Valor de «Tipo de reporte» del reporte de los diplomas generados de la APM. */
export const TIPO_REPORTE_DIPLOMAS = 'diplomas';

/**
 * Entidad: solo la elige el perfil Profesional en el «Reporte de los diplomas generados de la APM» (opcional); el perfil
 * Entidad no la ve porque ya es su propia entidad. Por ahora solo «037» es seleccionable (las demás van deshabilitadas,
 * como el ejemplo).
 */
export const ENTIDADES: (TextFieldOption & { disabled?: boolean })[] = [
  { label: '037. Ministerio de vivienda, construcción y saneamiento', value: '037' },
  { label: '010. Ministerio de educación', value: '010', disabled: true },
  { label: '013. Ministerio de salud', value: '013', disabled: true },
];

/** El año de la APM se elige como el rango completo. */
export const ANIOS: TextFieldOption[] = [{ label: '2027 - 2029', value: '2027-2029' }];

export const VERSIONES: TextFieldOption[] = [
  { label: 'Versión Nro 1', value: 'v1' },
  { label: 'Versión Nro 2', value: 'v2' },
];

/**
 * Estructura: solo visible para el «Reporte detallado de la APM». Por ahora solo «APM de gastos» es seleccionable;
 * las demás van deshabilitadas porque aún no hay datos/tablas para ellas.
 */
export const ESTRUCTURAS: (TextFieldOption & { disabled?: boolean })[] = [
  { label: 'APM de gastos', value: 'gastos' },
  { label: 'Anexo 1', value: 'anexo1', disabled: true },
  { label: 'Anexo 2', value: 'anexo2', disabled: true },
  { label: 'Pie de página', value: 'pie-pagina', disabled: true },
];

/** Filas de ejemplo del reporte (como en el diseño de Figma). */
export const FILAS_REPORTE_APM: QueryReportRow[] = [
  {
    linea: '1',
    entidadPliego: '037. Ministerio de vivienda, construcción y saneamiento',
    fuenteFinanciamiento: '1. Recursos ordinarios',
    subfuenteFinanciamiento: '19. Recursos por operaciones oficiales de crédito',
    categoriaGasto: '5. Gastos corrientes',
    generica: '1. Personal y obligaciones sociales',
    anio2027: '183,115,348.00',
    anio2028: '183,313,009.00',
    anio2029: '184,043,956.00',
    proceso: 'APM',
  },
  {
    linea: '2',
    entidadPliego: '037. Ministerio de vivienda, construcción y saneamiento',
    fuenteFinanciamiento: '1. Recursos ordinarios',
    subfuenteFinanciamiento: '19. Recursos por operaciones oficiales de crédito',
    categoriaGasto: '5. Gastos corrientes',
    generica: '1. Personal y obligaciones sociales',
    anio2027: '1,501,030.00',
    anio2028: '1,501,030.00',
    anio2029: '1,501,030.00',
    proceso: 'APM',
  },
  {
    linea: '3',
    entidadPliego: '037. Ministerio de vivienda, construcción y saneamiento',
    fuenteFinanciamiento: '1. Recursos ordinarios',
    subfuenteFinanciamiento: '19. Recursos por operaciones oficiales de crédito',
    categoriaGasto: '5. Gastos corrientes',
    generica: '1. Personal y obligaciones sociales',
    anio2027: '165,642,053.00',
    anio2028: '165,642,053.00',
    anio2029: '165,642,053.00',
    proceso: 'APM',
  },
  {
    linea: '4',
    entidadPliego: '037. Ministerio de vivienda, construcción y saneamiento',
    fuenteFinanciamiento: '1. Recursos ordinarios',
    subfuenteFinanciamiento: '19. Recursos por operaciones oficiales de crédito',
    categoriaGasto: '5. Gastos corrientes',
    generica: '1. Personal y obligaciones sociales',
    anio2027: '147,977,758.00',
    anio2028: '147,977,758.00',
    anio2029: '147,977,758.00',
    proceso: 'APM',
  },
  {
    linea: '5',
    entidadPliego: '037. Ministerio de vivienda, construcción y saneamiento',
    fuenteFinanciamiento: '1. Recursos ordinarios',
    subfuenteFinanciamiento: '19. Recursos por operaciones oficiales de crédito',
    categoriaGasto: '5. Gastos corrientes',
    generica: '1. Personal y obligaciones sociales',
    anio2027: '374,077,456.00',
    anio2028: '374,077,456.00',
    anio2029: '374,077,456.00',
    proceso: 'APM',
  },
];

/**
 * Columnas del «Reporte de los diplomas generados de la APM»: lista de documentos PDF. El perfil Profesional ve la
 * columna «Entidad»; el perfil Entidad no (ya es su entidad). La última columna, de acciones (ver/descargar), es solo
 * de presentación. `incluirEntidad` decide si se muestra «Entidad».
 */
export function columnasDiplomas(incluirEntidad: boolean): QueryReportColumn[] {
  return [
    { key: 'anio', label: 'Año', width: 90 },
    { key: 'codigo', label: 'Código', width: 110 },
    ...(incluirEntidad ? [{ key: 'entidad', label: 'Entidad', width: 300 } as QueryReportColumn] : []),
    { key: 'documento', label: 'Documento', kind: 'document', width: 300 },
    { key: 'estructura', label: 'Estructura', width: 180 },
    { key: 'fechaGeneracion', label: 'Fecha de generación', width: 200 },
    { key: 'acciones', label: '', kind: 'actions', width: 110, fixed: true },
  ];
}

/** Filas de ejemplo del reporte de diplomas (un PDF por estructura), como en el diseño de Figma. */
export const FILAS_DIPLOMAS: QueryReportRow[] = [
  { codigo: '1', anio: '2027', entidad: '037. Ministerio de vivienda, construcción y saneamiento', documento: 'GAST_111110037000.pdf', estructura: '1. APM GASTOS', fechaGeneracion: '28/11/2026 10:42:40', proceso: 'APM' },
  { codigo: '2', anio: '2027', entidad: '037. Ministerio de vivienda, construcción y saneamiento', documento: 'ANX1_111110037000.pdf', estructura: '2. ANEXO 1', fechaGeneracion: '28/11/2026 10:42:40', proceso: 'APM' },
  { codigo: '3', anio: '2027', entidad: '037. Ministerio de vivienda, construcción y saneamiento', documento: 'ANX2_111110037000.pdf', estructura: '3. ANEXO 2', fechaGeneracion: '28/11/2026 10:42:40', proceso: 'APM' },
  { codigo: '4', anio: '2027', entidad: '037. Ministerio de vivienda, construcción y saneamiento', documento: 'PIEP_111110037000.pdf', estructura: '4. PIE DE PÁGINA', fechaGeneracion: '28/11/2026 10:42:40', proceso: 'APM' },
];
