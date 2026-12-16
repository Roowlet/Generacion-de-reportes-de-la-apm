/**
 * Rutas e ids del proceso «Generación de reporte APM».
 * El `PROCESS_ID` es la hoja «Configuración de la generación de reporte APM»
 * del árbol de procesos (`DEFAULT_PROCESS_TREE`): con él se arman las migas de pan.
 */
export const PROCESS_ROUTE = '/procesos/generacion-reporte-apm';

/** Hoja del árbol de procesos que abre esta pantalla (Configuración). */
export const PROCESS_ID = 'generacion-reporte-apm-configuracion';

export const PROCESO_NOMBRE = 'Generación de reporte APM';

/** Pantalla «Consultas y reportes» del reporte de la APM (solo rol visualizador de consultas). */
export const CONSULTAS_ROUTE = '/procesos/generacion-reporte-apm/consultas';

/** Hoja del árbol de procesos que abre la pantalla de consultas (para las migas de pan). */
export const CONSULTAS_PROCESS_ID = 'generacion-reporte-apm-consultas';
