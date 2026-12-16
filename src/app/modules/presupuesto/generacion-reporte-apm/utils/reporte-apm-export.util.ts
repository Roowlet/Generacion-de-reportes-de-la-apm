import type { QueryReportColumn, QueryReportExportFormat, QueryReportRow } from '../../../../shared/types/query-report.types';

/** Contexto del reporte para el archivo: su tipo y las condiciones de búsqueda (parámetros aplicados). */
export interface ReporteApmContexto {
  /** «Detallado», «Diplomas generados», etc. */
  tipoInforme: string;
  /** Parámetros aplicados, con su etiqueta y su valor legible. */
  condiciones: { label: string; value: string }[];
}

const GRUPO_ASIGNACION = 'Asignación presupuestaria';
const AZUL = 'FF1F4E79';
const AZUL_CLARO = 'FFDCE6F1';

const formatoMonto = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** «1,250,300.00» → 1250300. */
const aNumero = (valor: string): number => Number(String(valor).replace(/,/g, '')) || 0;

const esAsignacion = (columna: QueryReportColumn): boolean => columna.group === GRUPO_ASIGNACION;

/** Formato de celda para montos: «S/ 1,234,567.00». */
const FORMATO_MONTO_EXCEL = '"S/ "#,##0.00';
const LOGO_SVG = 'assets/figma/logos/siaf-rp-default-color.svg';

/**
 * Rasteriza el logo SiAF-RP (SVG) a PNG en el navegador, porque exceljs no incrusta SVG. Devuelve el base64 y su
 * tamaño en px. Si algo falla (sin red, canvas bloqueado), devuelve null y el export sigue sin logo.
 */
async function logoPngBase64(): Promise<{ base64: string; width: number; height: number } | null> {
  try {
    const svg = await fetch(LOGO_SVG).then((r) => r.text());
    const width = 188;
    const height = 48; // Relación del viewBox (160.372 × 40.8904).
    const escala = 2; // Se rasteriza al doble para que se vea nítido.
    // El SVG viene con width/height al 100%: se le fija un tamaño para que tenga medidas intrínsecas.
    const svgDimensionado = svg.replace('width="100%"', `width="${width}"`).replace('height="100%"', `height="${height}"`);
    const url = URL.createObjectURL(new Blob([svgDimensionado], { type: 'image/svg+xml' }));
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('no se pudo cargar el logo'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = width * escala;
    canvas.height = height * escala;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      URL.revokeObjectURL(url);
      return null;
    }
    ctx.drawImage(img, 0, 0, width * escala, height * escala);
    URL.revokeObjectURL(url);
    return { base64: canvas.toDataURL('image/png').split(',')[1], width, height };
  } catch {
    return null;
  }
}

/** Descarga un Blob como archivo. */
function descargar(blob: Blob, nombre: string): void {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  URL.revokeObjectURL(url);
}

/** Suma de cada columna de «Asignación presupuestaria», por clave. */
function totalesAsignacion(columnas: QueryReportColumn[], filas: QueryReportRow[]): Record<string, number> {
  const totales: Record<string, number> = {};
  for (const columna of columnas) {
    if (esAsignacion(columna)) {
      totales[columna.key] = filas.reduce((suma, fila) => suma + aNumero(String(fila[columna.key] ?? '')), 0);
    }
  }
  return totales;
}

/**
 * Genera el archivo de «Exportar» del reporte de la APM con las filas que muestra la tabla (tras buscar y filtrar).
 * El Excel sigue el diseño de Figma: título, «Tipo de informe», «Condiciones de búsqueda» (los parámetros aplicados),
 * «Resultados de la búsqueda» con las columnas agrupadas y la fila «TOTAL» de la asignación presupuestaria. El PDF
 * lleva los mismos datos en una tabla. La plantilla solo avisa el formato; el archivo lo arma la pantalla, y las
 * librerías se cargan al exportar.
 */
export async function exportarReporteApm(
  formato: QueryReportExportFormat,
  columnas: QueryReportColumn[],
  filas: QueryReportRow[],
  contexto: ReporteApmContexto,
): Promise<void> {
  const fecha = new Date().toISOString().slice(0, 10);
  const nombre = `reporte-apm-${fecha}`;
  const encabezados = columnas.map((c) => c.label);
  const totales = totalesAsignacion(columnas, filas);
  const idxPrimeraAsignacion = columnas.findIndex(esAsignacion);

  if (formato === 'csv') {
    const escapar = (valor: string) => (/[",\n;]/.test(valor) ? `"${valor.replace(/"/g, '""')}"` : valor);
    const valores = filas.map((fila) => columnas.map((c) => String(fila[c.key] ?? '')));
    const contenido = [encabezados, ...valores].map((linea) => linea.map(escapar).join(',')).join('\n');
    // BOM para que Excel abra bien las tildes.
    descargar(new Blob(['﻿' + contenido], { type: 'text/csv;charset=utf-8' }), `${nombre}.csv`);
    return;
  }

  if (formato === 'excel') {
    await exportarExcel(nombre, columnas, filas, contexto, totales, idxPrimeraAsignacion);
    return;
  }

  await exportarPdf(nombre, columnas, filas, contexto, totales, idxPrimeraAsignacion);
}

async function exportarExcel(
  nombre: string,
  columnas: QueryReportColumn[],
  filas: QueryReportRow[],
  contexto: ReporteApmContexto,
  totales: Record<string, number>,
  idxPrimeraAsignacion: number,
): Promise<void> {
  const { Workbook } = await import('exceljs');
  const libro = new Workbook();
  const hoja = libro.addWorksheet('Reporte de la APM');
  const nCols = columnas.length;

  columnas.forEach((c, i) => {
    hoja.getColumn(i + 1).width = Math.max(14, Math.round((c.width ?? 140) / 7));
  });

  const borde = { style: 'thin' as const, color: { argb: 'FFBFBFBF' } };
  const bordes = { top: borde, left: borde, bottom: borde, right: borde };

  // Título.
  hoja.mergeCells(1, 1, 1, nCols);
  const titulo = hoja.getCell(1, 1);
  titulo.value = 'Generación de reportes de la APM';
  titulo.font = { bold: true, size: 16, color: { argb: AZUL } };
  hoja.getRow(1).height = 34;

  // Logo SiAF-RP a la derecha del título (rasterizado; si falla, el export sigue sin logo).
  const logo = await logoPngBase64();
  if (logo) {
    const idImagen = libro.addImage({ base64: logo.base64, extension: 'png' });
    hoja.addImage(idImagen, {
      tl: { col: Math.max(0, nCols - 2.4), row: 0.2 },
      ext: { width: logo.width, height: logo.height },
      editAs: 'oneCell',
    });
  }

  // Línea azul bajo el título.
  hoja.mergeCells(5, 1, 5, nCols);
  hoja.getCell(5, 1).border = { bottom: { style: 'medium', color: { argb: AZUL } } };

  // Tipo de informe.
  hoja.getCell(3, 1).value = 'Tipo de informe:';
  hoja.getCell(3, 1).font = { color: { argb: AZUL } };
  hoja.getCell(4, 1).value = contexto.tipoInforme;
  hoja.getCell(4, 1).font = { bold: true, color: { argb: AZUL } };

  // Condiciones de búsqueda (parámetros aplicados), en fila: etiqueta arriba, valor abajo.
  hoja.getCell(6, 1).value = 'Condiciones de búsqueda';
  hoja.getCell(6, 1).font = { bold: true, size: 12, color: { argb: AZUL } };
  contexto.condiciones.forEach((cond, i) => {
    const col = 1 + i * 2;
    const etiqueta = hoja.getCell(8, col);
    etiqueta.value = cond.label;
    etiqueta.font = { bold: true };
    hoja.getCell(9, col).value = cond.value;
  });

  // Resultados de la búsqueda.
  hoja.getCell(11, 1).value = 'Resultados de la búsqueda';
  hoja.getCell(11, 1).font = { bold: true, size: 12, color: { argb: AZUL } };

  // Encabezado agrupado en dos filas: arriba el grupo (fusionado), abajo la columna; las columnas sin grupo se fusionan en vertical.
  const filaGrupo = 13;
  const filaColumna = 14;
  let i = 0;
  let col = 1;
  while (i < columnas.length) {
    const actual = columnas[i];
    if (actual.group) {
      let j = i;
      while (j < columnas.length && columnas[j].group === actual.group) j++;
      const span = j - i;
      if (span > 1) hoja.mergeCells(filaGrupo, col, filaGrupo, col + span - 1);
      hoja.getCell(filaGrupo, col).value = actual.group;
      for (let k = 0; k < span; k++) hoja.getCell(filaColumna, col + k).value = columnas[i + k].label;
      col += span;
      i = j;
    } else {
      hoja.mergeCells(filaGrupo, col, filaColumna, col);
      hoja.getCell(filaGrupo, col).value = actual.label;
      col += 1;
      i += 1;
    }
  }
  for (let r = filaGrupo; r <= filaColumna; r++) {
    for (let c = 1; c <= nCols; c++) {
      const celda = hoja.getCell(r, c);
      celda.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } };
      celda.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      celda.border = bordes;
    }
  }

  // Filas de datos.
  let fila = filaColumna + 1;
  for (const registro of filas) {
    columnas.forEach((c, idx) => {
      const celda = hoja.getCell(fila, idx + 1);
      const valor = String(registro[c.key] ?? '');
      if (esAsignacion(c)) {
        // Monto real con formato «S/ #,##0.00» (así Excel lo alinea y puede sumarlo).
        celda.value = aNumero(valor);
        celda.numFmt = FORMATO_MONTO_EXCEL;
        celda.alignment = { vertical: 'top', horizontal: 'right' };
      } else {
        celda.value = valor;
        celda.alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
      }
      celda.border = bordes;
    });
    fila++;
  }

  // Fila TOTAL: «TOTAL» a la derecha sobre las columnas de la izquierda y la suma bajo cada año.
  if (idxPrimeraAsignacion > 0) {
    hoja.mergeCells(fila, 1, fila, idxPrimeraAsignacion);
    const celdaTotal = hoja.getCell(fila, 1);
    celdaTotal.value = 'TOTAL';
    celdaTotal.font = { bold: true };
    celdaTotal.alignment = { horizontal: 'right' };
    celdaTotal.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL_CLARO } };
  }
  columnas.forEach((c, idx) => {
    if (esAsignacion(c)) {
      const celda = hoja.getCell(fila, idx + 1);
      celda.value = totales[c.key] ?? 0;
      celda.numFmt = FORMATO_MONTO_EXCEL;
      celda.font = { bold: true };
      celda.alignment = { horizontal: 'right' };
      celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL_CLARO } };
      celda.border = bordes;
    }
  });

  const buffer = await libro.xlsx.writeBuffer();
  descargar(
    new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `${nombre}.xlsx`,
  );
}

async function exportarPdf(
  nombre: string,
  columnas: QueryReportColumn[],
  filas: QueryReportRow[],
  contexto: ReporteApmContexto,
  totales: Record<string, number>,
  idxPrimeraAsignacion: number,
): Promise<void> {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const pdf = new jsPDF({ orientation: 'landscape' });

  pdf.setFontSize(14);
  pdf.text('Generación de reportes de la APM', 14, 16);
  pdf.setFontSize(10);
  pdf.text(`Tipo de informe: ${contexto.tipoInforme}`, 14, 23);
  const condiciones = contexto.condiciones.map((c) => `${c.label}: ${c.value}`).join('    ');
  if (condiciones) pdf.text(condiciones, 14, 29);

  const encabezados = columnas.map((c) => c.label);
  const cuerpo = filas.map((fila) =>
    columnas.map((c) => {
      const valor = String(fila[c.key] ?? '');
      return esAsignacion(c) && valor ? `S/ ${valor}` : valor;
    }),
  );
  // Fila TOTAL (solo si hay asignación presupuestaria; en la lista de diplomas no la hay).
  if (idxPrimeraAsignacion >= 0) {
    const filaTotal = columnas.map((c, idx) => {
      if (esAsignacion(c)) return `S/ ${formatoMonto.format(totales[c.key] ?? 0)}`;
      if (idx === idxPrimeraAsignacion - 1) return 'TOTAL';
      return '';
    });
    cuerpo.push(filaTotal);
  }

  autoTable(pdf, {
    head: [encabezados],
    body: cuerpo,
    startY: 35,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [31, 78, 121] },
  });
  pdf.save(`${nombre}.pdf`);
}
