import { Routes } from '@angular/router';

/** Procesos del área de presupuesto: «Generación de reporte APM» y «Modificación de la APM». */
export const PRESUPUESTO_ROUTES: Routes = [
  {
    // Proceso «Generación de reporte APM»: Catálogo de Versiones (importación de estructura).
    path: 'procesos/generacion-reporte-apm',
    loadComponent: () =>
      import('./generacion-reporte-apm/pages/catalogo-versiones/generacion-reporte-apm.component').then(
        (m) => m.GeneracionReporteApmComponent,
      ),
  },
  {
    // «Consultas y reportes» del reporte de la APM: solo el rol visualizador de consultas.
    path: 'procesos/generacion-reporte-apm/consultas',
    loadComponent: () =>
      import('./generacion-reporte-apm/pages/consultas/generacion-reporte-apm-consultas.component').then(
        (m) => m.GeneracionReporteApmConsultasComponent,
      ),
    data: { roles: ['consultas_viewer'], permissions: ['document.read'] },
  },
  {
    // La ruta base del proceso redirige a la solicitud (no hay página de Documentos y registros).
    path: 'procesos/modificacion-apm',
    pathMatch: 'full',
    redirectTo: 'procesos/modificacion-apm/solicitud',
  },
  {
    path: 'procesos/modificacion-apm/solicitud',
    loadComponent: () =>
      import('./modificacion-apm/pages/solicitud/modificacion-apm-request.component').then(
        (m) => m.ModificacionApmRequestComponent,
      ),
  },
  {
    path: 'procesos/modificacion-apm/solicitud/:id',
    loadComponent: () =>
      import('./modificacion-apm/pages/solicitud/modificacion-apm-request.component').then(
        (m) => m.ModificacionApmRequestComponent,
      ),
  },
  {
    // La ruta base del proceso redirige a la solicitud (pantalla única del catálogo).
    path: 'procesos/catalogo-subtipo-accion',
    pathMatch: 'full',
    redirectTo: 'procesos/catalogo-subtipo-accion/solicitud',
  },
  {
    path: 'procesos/catalogo-subtipo-accion/solicitud',
    loadComponent: () =>
      import('./catalogo-subtipo-accion/pages/solicitud/catalogo-subtipo-accion-request.component').then(
        (m) => m.CatalogoSubtipoAccionRequestComponent,
      ),
  },
];
