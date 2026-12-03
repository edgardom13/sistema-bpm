import { Injectable } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { ConfigService } from './config.service';
import * as ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface FormatConfig {
  title: string;
  code: string;
  excelCols: { key: string; header: string; width: number }[];
  pdfCols: string[];
}

@Injectable({
  providedIn: 'root'
})
export class ExportService {
  private logoBase64: string | null = null;
  private firmaBase64: string | null = null;

  constructor(
    private supabaseService: SupabaseService,
    private configService: ConfigService
  ) {}

  public getSupabase() {
    return this.supabaseService.getSupabase();
  }

  private normalizeFormatType(formatType: string): string {
    const map: { [key: string]: string } = {
      'SGI-FPH-03': 'higienicas',
      'SGI-FIR-04': 'residuos',
      'SGI-FPC-05': 'plagas',
      'SGI-FCFA-07': 'ph-cloro',
      'SGI-TZP-08': 'devolucion',
      'SGI-FMP-09': 'materia-prima',
      'SGI-FTHR-11': 'temp-hr',
      'SGI-FT-01': 'temp-hornos',
      'SGI-FLD-02': 'limpieza',
      'SGI-FVL-06': 'verificacion-limpieza'
    };
    return map[formatType] || formatType;
  }

  private getFormatConfig(formatType: string): FormatConfig {
    const type = this.normalizeFormatType(formatType);
    switch (type) {
      case 'temp-hornos':
        return {
          title: 'CONTROL DE TEMPERATURA DE HORNOS', code: 'SGI-FT-01',
          excelCols: [
            { key: 'fecha', header: 'Fecha', width: 15 }, { key: 'jornada', header: 'Jornada', width: 15 },
            { key: 'horno_1', header: 'Horno 1 (°C)', width: 15 }, { key: 'horno_2', header: 'Horno 2 (°C)', width: 15 },
            { key: 'responsable', header: 'Responsable', width: 25 },
            { key: 'observacion', header: 'Observaciones', width: 40 }
          ],
          pdfCols: ['Fecha', 'Jornada', 'H1 (°C)', 'H2 (°C)', 'Responsable', 'Observaciones']
        };
      case 'limpieza':
        return {
          title: 'LIMPIEZA Y DESINFECCIÓN', code: 'SGI-FLD-02',
          excelCols: [
            { key: 'fecha', header: 'Fecha', width: 15 }, { key: 'aspecto', header: 'Aspecto a Evaluar', width: 30 },
            { key: 'responsable', header: 'Responsable', width: 25 }, { key: 'actividad', header: 'Actividad', width: 15 },
            { key: 'agente', header: 'Agente', width: 25 }, { key: 'concentracion', header: 'Concentración', width: 15 },
            { key: 'frecuencia', header: 'Frecuencia', width: 15 },
            { key: 'observacion', header: 'Observaciones', width: 40 }
          ],
          pdfCols: ['Fecha', 'Aspecto', 'Responsable', 'Actividad', 'Agente', 'Conc.', 'Frec.', 'Observaciones']
        };
      case 'verificacion-limpieza':
        return {
          title: 'VERIFICACIÓN DE LIMPIEZA', code: 'SGI-FVL-06',
          excelCols: [
            { key: 'fecha', header: 'Fecha', width: 15 }, { key: 'aspecto', header: 'Aspecto a Evaluar', width: 35 },
            { key: 'responsable', header: 'Responsable', width: 25 }, { key: 'cumple', header: 'Cumple', width: 15 },
            { key: 'procedimiento', header: 'Procedimiento', width: 25 }, { key: 'verificado', header: 'Verificado Por', width: 25 },
            { key: 'observacion', header: 'Observaciones', width: 40 }
          ],
          pdfCols: ['Fecha', 'Aspecto', 'Responsable', 'Cumple', 'Proced.', 'Verificado', 'Observaciones']
        };
      case 'higienicas':
        return {
          title: 'PRÁCTICAS HIGIÉNICAS', code: 'SGI-FPH-03',
          excelCols: [
            { key: 'fecha', header: 'Fecha', width: 15 }, { key: 'evaluado', header: 'Evaluado', width: 25 },
            { key: 'item', header: 'Ítem a Evaluar', width: 40 }, { key: 'cumple', header: 'Cumple', width: 15 },
            { key: 'observacion', header: 'Observaciones', width: 40 }, { key: 'responsable', header: 'Responsable Checkeo', width: 25 }
          ],
          pdfCols: ['Fecha', 'Evaluado', 'Ítem', 'Cumple', 'Observaciones', 'Responsable']
        };
      case 'residuos':
        return {
          title: 'INSPECCIÓN DE RESIDUOS', code: 'SGI-FIR-04',
          excelCols: [
            { key: 'fecha', header: 'Fecha', width: 15 }, { key: 'responsable', header: 'Responsable', width: 25 },
            { key: 'area', header: 'Área Inspeccionada', width: 25 }, { key: 'tipo', header: 'Tipo Residuo', width: 15 },
            { key: 'actividad', header: 'Actividad a Verificar', width: 40 }, { key: 'verificacion', header: 'Cumple', width: 15 },
            { key: 'observacion', header: 'Observaciones', width: 40 }
          ],
          pdfCols: ['Fecha', 'Responsable', 'Área', 'Tipo', 'Actividad', 'Cumple', 'Observaciones']
        };
      case 'plagas':
        return {
          title: 'CONTROL DE PLAGAS', code: 'SGI-FPC-05',
          excelCols: [
            { key: 'fecha', header: 'Fecha', width: 15 }, { key: 'responsable', header: 'Responsable', width: 25 },
            { key: 'area', header: 'Área Inspeccionada', width: 25 }, { key: 'aspecto', header: 'Aspecto a Verificar', width: 40 },
            { key: 'verificacion', header: 'Cumple', width: 15 },
            { key: 'observacion', header: 'Observaciones', width: 40 }
          ],
          pdfCols: ['Fecha', 'Responsable', 'Área', 'Aspecto', 'Cumple', 'Observaciones']
        };
      case 'ph-cloro':
        return {
          title: 'SEGUIMIENTO pH Y CLORO', code: 'SGI-FCFA-07',
          excelCols: [
            { key: 'fecha', header: 'Fecha', width: 15 }, { key: 'punto', header: 'Punto de Toma', width: 25 },
            { key: 'ph', header: 'pH', width: 10 }, { key: 'cloro', header: 'Cloro (mg/L)', width: 15 },
            { key: 'observacion', header: 'Observaciones', width: 50 }
          ],
          pdfCols: ['Fecha', 'Punto de Toma', 'pH', 'Cloro (mg/L)', 'Observaciones']
        };
      case 'devolucion':
        return {
          title: 'DEVOLUCIÓN DE PRODUCTO', code: 'SGI-TZP-08',
          excelCols: [
            { key: 'fecha', header: 'Fecha Registro', width: 15 }, { key: 'producto', header: 'Producto', width: 30 },
            { key: 'cantidad', header: 'Cantidad', width: 15 }, { key: 'fecha_devolucion', header: 'F. Devolución', width: 15 },
            { key: 'cliente', header: 'Cliente', width: 25 }, { key: 'causa', header: 'Causa', width: 25 },
            { key: 'observacion', header: 'Observaciones', width: 40 }
          ],
          pdfCols: ['Fecha', 'Producto', 'Cant.', 'F. Dev.', 'Cliente', 'Causa', 'Observaciones']
        };
      case 'materia-prima':
        return {
          title: 'CONTROL DE MATERIA PRIMA', code: 'SGI-FMP-09',
          excelCols: [
            { key: 'fecha', header: 'Fecha', width: 15 }, { key: 'proveedor', header: 'Proveedor', width: 25 },
            { key: 'producto', header: 'Producto', width: 25 }, { key: 'vencimiento', header: 'F. Vencimiento', width: 15 },
            { key: 'temperatura', header: 'Temp (°C)', width: 15 }, { key: 'aprobado', header: 'Aprobado', width: 15 },
            { key: 'observacion', header: 'Observaciones', width: 30 }, { key: 'operario', header: 'Operario', width: 25 }
          ],
          pdfCols: ['Fecha', 'Proveedor', 'Producto', 'F. Venc.', 'Temp', 'Aprob.', 'Obs.', 'Operario']
        };
      case 'temp-hr':
        return {
          title: 'CONTROL DE TEMP Y HR', code: 'SGI-FTHR-11',
          excelCols: [
            { key: 'fecha', header: 'Fecha', width: 15 }, { key: 'hora', header: 'Hora', width: 15 },
            { key: 'temperatura', header: 'Temp (°C)', width: 15 }, { key: 'hr', header: 'HR (%)', width: 15 },
            { key: 'observacion', header: 'Observaciones', width: 40 }
          ],
          pdfCols: ['Fecha', 'Hora', 'Temp (°C)', 'HR (%)', 'Observaciones']
        };
      default:
        return {
          title: 'REGISTRO DE CONTROL', code: 'SGI-GEN-01',
          excelCols: [ { key: 'fecha', header: 'Fecha', width: 15 }, { key: 'data', header: 'Datos', width: 100 } ],
          pdfCols: ['Fecha', 'Datos']
        };
    }
  }

  // ✅ NUEVO: Método para obtener el texto real del aspecto evaluado según su índice
  private getAspectoText(formatType: string, idx: number): string {
    const aspectos: { [key: string]: string[] } = {
      'higienicas': [
        'Utiliza correctamente su uniforme de dotación limpio y en buen estado',
        'Ingresa y sale del area de trabajo con el uniforme de dotación',
        'Delantal plástico atado al cuerpo',
        'Lava y desinfecta sus manos y/o guantes siempre que se requiere',
        'Cabello recogido y cubierto totalmente',
        'No usa joyas, relojes ni objetos personales durante el proceso',
        'Mantiene las uñas cortas, limpias y sin esmalte',
        'No fuma, come ni bebe en las áreas de proceso',
        'Reporta enfermedades o heridas',
        'Utiliza correctamente los elementos de protección personal',
        'Mantiene el área de trabajo ordenada y limpia',
        'Manipula adecuadamente los alimentos'
      ],
      'residuos-solidos': [
        'El área de almacenamiento de residuos se encuentra debidamente aislada de las demás áreas',
        'Las canecas se encuentran en buen estado, con tapa y pedal',
        'Las canecas están debidamente identificadas según el tipo de residuo',
        'Se realiza la separación adecuada de residuos orgánicos e inorgánicos',
        'Las canecas se encuentran limpias y desinfectadas',
        'Los residuos se retiran diariamente del área de producción',
        'Existe un cronograma de recolección de residuos',
        'El personal utiliza guantes para manejar residuos',
        'Las bolsas de residuos están debidamente cerradas',
        'No hay acumulación excesiva de residuos en el área',
        'Las canecas de residuos orgánicos se limpian diariamente',
        'Las canecas de residuos inorgánicos se limpian semanalmente'
      ],
      'residuos-liquidos': [
        'Las rejillas de protección de los drenajes se encuentran bien ubicadas y libres de residuos'
      ],
      'plagas': [
        'Se realiza inspección de plagas en el área',
        'No hay evidencia de roedores (heces, roeduras, huellas)',
        'No hay evidencia de insectos (cucarachas, hormigas, moscas)',
        'Las trampas de luz se encuentran funcionando correctamente',
        'Las cebaderas están debidamente ubicadas y señalizadas',
        'No hay acumulación de agua estancada',
        'Las puertas y ventanas están en buen estado (sin huecos)',
        'Las mallas de protección están en buen estado',
        'Se controla la presencia de plagas en las diferentes áreas de proceso, almacenamiento y empaque',
        'Se deja soporte del último servicio de fumigación y control de roedores',
        'Se hace rotación de los productos utilizados para el control de plagas y roedores'
      ]
    };

    const lista = aspectos[formatType];
    return lista && lista[idx] ? lista[idx] : `Ítem ${idx + 1}`;
  }

  private flattenData(data: any[], formatType?: string): any[] {
    const rows: any[] = [];
    for (const record of data) {
      const d = record.data || {};
      const currentType = formatType ? this.normalizeFormatType(formatType) : this.normalizeFormatType(record.format_type);
      const fecha = d.dia || d.fecha || record.created_at?.split('T')[0] || '';
      const rowBase: any = { formato: record.format_type || 'Genérico', fecha };

      switch (currentType) {
        case 'temp-hornos':
          rows.push({ ...rowBase, jornada: d.jornada, horno_1: d.horno_1, horno_2: d.horno_2, responsable: d.responsable, observacion: d.observaciones });
          break;
        case 'limpieza':
          rows.push({ ...rowBase, aspecto: d.aspecto_evaluar, responsable: d.responsable, actividad: d.actividad, agente: d.agente, concentracion: d.concentracion ? `${d.concentracion}%` : '', frecuencia: d.frecuencia, observacion: d.observaciones });
          break;
        case 'verificacion-limpieza':
          rows.push({ ...rowBase, aspecto: d.aspecto_evaluar, responsable: d.responsable, cumple: d.cumple, procedimiento: d.procedimiento, verificado: d.verificado, observacion: d.observaciones });
          break;
        case 'higienicas':
          (d.items || []).forEach((item: any, idx: number) => {
            rows.push({ 
              ...rowBase, 
              evaluado: d.nombre_evaluado, 
              item: this.getAspectoText('higienicas', idx), 
              cumple: item.cumple || 'N/A', 
              observacion: item.observaciones || '', 
              responsable: d.responsable_checkeo 
            });
          });
          if ((d.items || []).length === 0) rows.push({ ...rowBase, evaluado: d.nombre_evaluado, item: 'Sin ítems', cumple: 'N/A', observacion: '', responsable: d.responsable_checkeo });
          break;
        case 'residuos':
          (d.items_solidos || []).forEach((item: any, idx: number) => {
            rows.push({ 
              ...rowBase, 
              responsable: d.responsable, 
              area: d.area_inspeccionada, 
              tipo: 'Sólido', 
              actividad: this.getAspectoText('residuos-solidos', idx), 
              verificacion: item.cumple || item.verificacion || 'N/A', 
              observacion: item.observaciones || '' 
            });
          });
          (d.items_liquidos || []).forEach((item: any, idx: number) => {
            rows.push({ 
              ...rowBase, 
              responsable: d.responsable, 
              area: d.area_inspeccionada, 
              tipo: 'Líquido', 
              actividad: this.getAspectoText('residuos-liquidos', idx), 
              verificacion: item.cumple || item.verificacion || 'N/A', 
              observacion: item.observaciones || '' 
            });
          });
          if ((d.items_solidos || []).length === 0 && (d.items_liquidos || []).length === 0) {
            rows.push({ ...rowBase, responsable: d.responsable, area: d.area_inspeccionada, tipo: 'N/A', actividad: 'Sin actividades', verificacion: 'N/A', observacion: d.observaciones_generales || '' });
          }
          break;
        case 'plagas':
          (d.items_plagas || []).forEach((item: any, idx: number) => {
            rows.push({ 
              ...rowBase, 
              responsable: d.responsable, 
              area: d.area_inspeccionada, 
              aspecto: this.getAspectoText('plagas', idx), 
              verificacion: item.cumple || item.verificacion || 'N/A', 
              observacion: item.observaciones || '' 
            });
          });
          if ((d.items_plagas || []).length === 0) rows.push({ ...rowBase, responsable: d.responsable, area: d.area_inspeccionada, aspecto: 'Sin aspectos', verificacion: 'N/A', observacion: d.medidas_preventivas || '' });
          break;
        case 'ph-cloro':
          rows.push({ ...rowBase, punto: d.punto_toma_de, ph: d.ph, cloro: d.cloro, observacion: d.observaciones });
          break;
        case 'devolucion':
          rows.push({ ...rowBase, producto: d.nombre_producto, cantidad: d.cantidad, fecha_devolucion: d.fecha_devolucion, cliente: d.cliente, causa: d.causa_devolucion, observacion: d.observaciones });
          break;
        case 'materia-prima':
          (d.items_mp || []).forEach((item: any) => {
            rows.push({ ...rowBase, proveedor: item.proveedor, producto: item.producto, vencimiento: item.fecha_vencimiento, temperatura: item.temperatura, aprobado: item.aprobado || item.cumple || 'N/A', observacion: item.observaciones || '', operario: d.operario_responsable });
          });
          if ((d.items_mp || []).length === 0) rows.push({ ...rowBase, proveedor: 'N/A', producto: 'N/A', vencimiento: 'N/A', temperatura: 'N/A', aprobado: 'N/A', observacion: d.observaciones_generales || '', operario: d.operario_responsable });
          break;
        case 'temp-hr':
          (d.items_temp_hr || []).forEach((item: any) => {
            rows.push({ ...rowBase, hora: item.hora, temperatura: item.temperatura, hr: item.hr, observacion: item.observaciones || '' });
          });
          if ((d.items_temp_hr || []).length === 0) rows.push({ ...rowBase, hora: 'N/A', temperatura: 'N/A', hr: 'N/A', observacion: d.observaciones_generales || '' });
          break;
        default:
          const flatRow: any = { ...rowBase };
          for (const key in d) {
            if (typeof d[key] !== 'object' && d[key] !== null && !key.startsWith('items_')) flatRow[key] = d[key];
          }
          rows.push(flatRow);
          break;
      }
    }
    return rows;
  }

  async getFilteredData(filters: any) {
    let query = this.getSupabase().from('checklists').select('*').eq('plant_id', '00000000-0000-0000-0000-000000000001');
    if (filters?.startDate && filters?.endDate) query = query.gte('data->>dia', filters.startDate).lte('data->>dia', filters.endDate);
    else if (filters?.startDate) query = query.gte('data->>dia', filters.startDate);
    else if (filters?.endDate) query = query.lte('data->>dia', filters.endDate);
    if (filters?.formatType) query = query.eq('format_type', filters.formatType);

    const { data, error } = await query.order('data->>dia', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  // ==================== EXPORTACIÓN EXCEL CONSOLIDADA ====================
  async exportToExcel(filters: any) {
    try {
      const data = await this.getFilteredData(filters);
      if (data.length === 0) return { success: false, error: 'No hay datos que coincidan con los filtros' };
      
      await this.loadLogoFromConfig();
      await this.loadFirmaFromSupabase();

      const workbook = new ExcelJS.Workbook();
      
      const groupedData = new Map<string, any[]>();
      for (const record of data) {
        const formatType = record.format_type || 'generico';
        if (!groupedData.has(formatType)) {
          groupedData.set(formatType, []);
        }
        groupedData.get(formatType)!.push(record);
      }

      let successCount = 0;
      for (const [formatType, records] of groupedData.entries()) {
        try {
          await this.addFormatSheetToExcel(workbook, formatType, records);
          successCount += records.length;
        } catch (err) {
          console.error(`Error exportando formato ${formatType}:`, err);
        }
      }

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const fileName = `Reporte_Consolidado_${new Date().toISOString().split('T')[0]}.xlsx`;
      saveAs(blob, fileName);

      return { success: true, count: successCount };
    } catch (error: any) {
      console.error('Error exportando a Excel:', error);
      return { success: false, error: error.message || 'Error desconocido' };
    }
  }

  private async addFormatSheetToExcel(workbook: ExcelJS.Workbook, formatType: string, records: any[]) {
    const config = this.getFormatConfig(formatType);
    const sheetName = config.title.substring(0, 31).replace(/[^a-zA-Z0-9\s]/g, '');
    const worksheet = workbook.addWorksheet(sheetName);
    worksheet.columns = config.excelCols.map(col => ({ key: col.key, width: col.width }));

    if (this.logoBase64) {
      try {
        const imageId = workbook.addImage({ base64: this.logoBase64, extension: 'png' });
        worksheet.addImage(imageId, { tl: { col: 0.3, row: 0.3 }, ext: { width: 90, height: 60 } });
      } catch (error) { console.warn('Error agregando logo:', error); }
    }

    worksheet.mergeCells('C1:E3');
    const titleCell = worksheet.getCell('C1');
    titleCell.value = config.title;
    titleCell.font = { bold: true, size: 14 };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };

    [{ label: 'CODIGO:', value: config.code }, { label: 'VERSION:', value: '01' }, { label: 'FECHA:', value: new Date().toLocaleDateString('es-ES') }, { label: 'PAGINA:', value: '1 DE 1' }].forEach((meta, index) => {
      const r = index + 1;
      worksheet.getCell(`F${r}`).value = `${meta.label} ${meta.value}`;
      worksheet.getCell(`F${r}`).font = { bold: true, size: 10 };
      worksheet.getCell(`F${r}`).alignment = { horizontal: 'left' };
      worksheet.getCell(`F${r}`).border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
    });

    const firstRecordDate = records[0].data?.dia || records[0].data?.fecha || records[0].created_at?.split('T')[0] || '';
    
    [5, 6].forEach(currentRow => {
      const isMes = currentRow === 6;
      worksheet.mergeCells(`A${currentRow}:B${currentRow}`);
      worksheet.getCell(`A${currentRow}`).value = isMes ? 'MES' : 'ESTABLECIMIENTO';
      worksheet.getCell(`A${currentRow}`).font = { bold: true, size: 11 };
      worksheet.getCell(`A${currentRow}`).border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };

      worksheet.mergeCells(`C${currentRow}:F${currentRow}`);
      worksheet.getCell(`C${currentRow}`).value = isMes ? this.getMonthName(firstRecordDate) : 'PLANTA DE PRODUCCION';
      worksheet.getCell(`C${currentRow}`).font = { bold: true, size: 11 };
      worksheet.getCell(`C${currentRow}`).border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
    });

    const headerRow = 8;
    config.excelCols.forEach((col, idx) => {
      const cell = worksheet.getCell(`${String.fromCharCode(65 + idx)}${headerRow}`);
      cell.value = col.header;
      cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFF8000' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
    });

    let row = headerRow + 1;
    const allRows = this.flattenData(records, formatType);
    
    for (const r of allRows) {
      config.excelCols.forEach((col, idx) => {
        const cell = worksheet.getCell(`${String.fromCharCode(65 + idx)}${row}`);
        cell.value = r[col.key] !== undefined ? r[col.key] : '';
        cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        if (['cumple', 'verificacion', 'aprobado'].includes(col.key)) cell.alignment = { horizontal: 'center' };
      });
      row++;
    }

    const minRows = 15;
    while (row < headerRow + 1 + minRows) {
      config.excelCols.forEach((_, idx) => {
        worksheet.getCell(`${String.fromCharCode(65 + idx)}${row}`).border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
      });
      row++;
    }

    const sigRow = row + 2;
    const sigCols = config.excelCols.length;
    const midCol = Math.floor(sigCols / 2);
    
    worksheet.mergeCells(`A${sigRow}:${String.fromCharCode(64 + midCol)}${sigRow + 1}`);
    const sigCell = worksheet.getCell(`A${sigRow}`);
    sigCell.value = 'JEFE DE CONTROL DE CALIDAD';
    sigCell.font = { bold: true, size: 10 };
    sigCell.alignment = { horizontal: 'center', vertical: 'bottom' };
    sigCell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };

    worksheet.mergeCells(`${String.fromCharCode(64 + midCol + 1)}${sigRow}:${String.fromCharCode(64 + sigCols)}${sigRow + 1}`);
    
    if (this.firmaBase64) {
      try {
        const imageId = workbook.addImage({ base64: this.firmaBase64, extension: 'png' });
        worksheet.addImage(imageId, { tl: { col: midCol - 0.5, row: sigRow - 0.5 }, ext: { width: 120, height: 40 } });
      } catch (e) { console.warn('Error agregando firma:', e); }
    }
  }

  // ==================== EXPORTACIÓN INDIVIDUAL EXCEL (Para Formulario Dinámico) ====================
  public async exportSingleRecordToExcel(record: any) {
    await this.loadLogoFromConfig();
    await this.loadFirmaFromSupabase();
    
    const workbook = new ExcelJS.Workbook();
    const formatType = record.format_type || 'generico';
    
    await this.addFormatSheetToExcel(workbook, formatType, [record]);
    
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const d = record.data || {};
    const fechaStr = d.dia || d.fecha || record.created_at?.split('T')[0] || 'sin_fecha';
    const config = this.getFormatConfig(formatType);
    const fileName = `${config.title.replace(/\s+/g, '_')}_${fechaStr}_${String(record.id).substring(0, 8)}.xlsx`;
    saveAs(blob, fileName);
  }

  // ==================== EXPORTACIÓN PDF CONSOLIDADA ====================
  async exportToPDF(filters: any) {
    try {
      const data = await this.getFilteredData(filters);
      if (data.length === 0) return { success: false, error: 'No hay datos que coincidan con los filtros' };
      
      await this.loadLogoFromConfig();
      await this.loadFirmaFromSupabase();

      const pdf = new jsPDF('l', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const marginX = 10;
      
      let isFirstPage = true;
      let successCount = 0;

      const groupedData = new Map<string, any[]>();
      for (const record of data) {
        const formatType = record.format_type || 'generico';
        if (!groupedData.has(formatType)) {
          groupedData.set(formatType, []);
        }
        groupedData.get(formatType)!.push(record);
      }

      for (const [formatType, records] of groupedData.entries()) {
        try {
          const config = this.getFormatConfig(formatType);
          const allRows = this.flattenData(records, formatType);
          
          if (!isFirstPage) {
            pdf.addPage();
          }
          isFirstPage = false;

          let yPos = 10;

          if (this.logoBase64) {
            try { pdf.addImage(this.logoBase64, 'PNG', marginX, yPos, 25, 18); } 
            catch (e) { console.warn('Error agregando logo:', e); }
          }

          pdf.setFontSize(7); pdf.setFont('helvetica', 'normal');
          const metaX = pageWidth - marginX - 45;
          pdf.text(`CODIGO: ${config.code}`, metaX, yPos + 2);
          pdf.text(`VERSION: 01`, metaX, yPos + 5);
          pdf.text(`FECHA: ${new Date().toLocaleDateString('es-ES')}`, metaX, yPos + 8);
          pdf.text(`PAGINA: 1 DE 1`, metaX, yPos + 11);

          pdf.setFontSize(12); pdf.setFont('helvetica', 'bold');
          pdf.text(config.title, pageWidth / 2, yPos + 6, { align: 'center' });

          yPos += 22;
          pdf.setDrawColor(0); pdf.setLineWidth(0.3);
          pdf.line(marginX, yPos, pageWidth - marginX, yPos);
          yPos += 6;

          pdf.setFontSize(9); pdf.setFont('helvetica', 'bold');
          pdf.text('ESTABLECIMIENTO', marginX, yPos);
          pdf.setFont('helvetica', 'normal');
          pdf.text('PLANTA DE PRODUCCION', marginX + 50, yPos);
          
          yPos += 8; pdf.line(marginX, yPos, pageWidth - marginX, yPos); yPos += 6;

          const firstRecordDate = records[0].data?.dia || records[0].data?.fecha || records[0].created_at?.split('T')[0] || '';
          pdf.setFont('helvetica', 'bold'); pdf.text('MES', marginX, yPos);
          pdf.setFont('helvetica', 'normal'); pdf.text(this.getMonthName(firstRecordDate), marginX + 50, yPos);
          
          yPos += 10; pdf.line(marginX, yPos, pageWidth - marginX, yPos); yPos += 8;

          const tableBody = allRows.map(r => config.excelCols.map(col => String(r[col.key] !== undefined ? r[col.key] : '')));

          autoTable(pdf, {
            startY: yPos, 
            head: [config.pdfCols], 
            body: tableBody, 
            theme: 'grid',
            headStyles: { fillColor: [255, 128, 0], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center', fontSize: 8, cellPadding: 2 },
            bodyStyles: { fontSize: 7, cellPadding: 2, halign: 'center' },
            styles: { lineColor: [0, 0, 0], lineWidth: 0.1, overflow: 'linebreak' },
            margin: { left: marginX, right: marginX },
            didDrawPage: (data: any) => {
                pdf.setFontSize(8);
                pdf.text(`Reporte generado el ${new Date().toLocaleDateString('es-ES')}`, marginX, pdf.internal.pageSize.getHeight() - 10);
            }
          });

          successCount += records.length;
        } catch (err) {
          console.error(`Error exportando formato ${formatType} a PDF:`, err);
        }
      }

      let footerY = (pdf as any).lastAutoTable?.finalY ? (pdf as any).lastAutoTable.finalY + 15 : pdf.internal.pageSize.getHeight() - 40;
      
      if (footerY > pdf.internal.pageSize.getHeight() - 30) {
        pdf.addPage();
        footerY = 20;
      }

      const obsHeight = 15;
      pdf.setDrawColor(0); pdf.setLineWidth(0.3);
      pdf.rect(marginX, footerY, pageWidth - (marginX * 2), obsHeight);
      pdf.setFontSize(8); pdf.setFont('helvetica', 'bold');
      pdf.text('OBSERVACIONES GENERALES:', marginX + 2, footerY + 5);
      pdf.setFont('helvetica', 'normal');
      pdf.text('REPORTE CONSOLIDADO DE REGISTROS', marginX + 2, footerY + 10);

      footerY += obsHeight + 15;
      const sigWidth = 70; const sigHeight = 20;
      const startX = (pageWidth - (sigWidth * 2) - 20) / 2;

      pdf.rect(startX, footerY, sigWidth, sigHeight);
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(8);
      pdf.text('JEFE DE CONTROL DE CALIDAD', startX + (sigWidth / 2), footerY + (sigHeight / 2), { align: 'center' });

      if (this.firmaBase64) {
        try {
          pdf.addImage(this.firmaBase64, 'PNG', startX + 5, footerY + 2, 60, 16);
        } catch (e) { console.warn('Error agregando firma:', e); }
      }

      const fileName = `Reporte_Consolidado_${new Date().toISOString().split('T')[0]}.pdf`;
      pdf.save(fileName);

      return { success: true, count: successCount };
    } catch (error: any) {
      console.error('Error exportando a PDF:', error);
      return { success: false, error: error?.message || 'Error desconocido al generar PDF' };
    }
  }

  // ==================== EXPORTACIÓN INDIVIDUAL PDF (Para Formulario Dinámico) ====================
  public async exportSingleRecordToPDF(record: any) {
    await this.loadLogoFromConfig();
    await this.loadFirmaFromSupabase();

    const formatType = record.format_type || 'generico';
    const config = this.getFormatConfig(formatType);
    const rows = this.flattenData([record], formatType);
    const d = record.data || {};
    const fechaStr = d.dia || d.fecha || record.created_at?.split('T')[0] || 'sin_fecha';

    const pdf = new jsPDF('l', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const marginX = 10;
    let yPos = 10;

    if (this.logoBase64) {
      try { pdf.addImage(this.logoBase64, 'PNG', marginX, yPos, 25, 18); } 
      catch (e) { console.warn('Error agregando logo:', e); }
    }

    pdf.setFontSize(7); pdf.setFont('helvetica', 'normal');
    const metaX = pageWidth - marginX - 45;
    pdf.text(`CODIGO: ${config.code}`, metaX, yPos + 2);
    pdf.text(`VERSION: 01`, metaX, yPos + 5);
    pdf.text(`FECHA: ${new Date().toLocaleDateString('es-ES')}`, metaX, yPos + 8);
    pdf.text(`PAGINA: 1 DE 1`, metaX, yPos + 11);

    pdf.setFontSize(12); pdf.setFont('helvetica', 'bold');
    pdf.text(config.title, pageWidth / 2, yPos + 6, { align: 'center' });

    yPos += 22;
    pdf.setDrawColor(0); pdf.setLineWidth(0.3);
    pdf.line(marginX, yPos, pageWidth - marginX, yPos);
    yPos += 6;

    pdf.setFontSize(9); pdf.setFont('helvetica', 'bold');
    pdf.text('ESTABLECIMIENTO', marginX, yPos);
    pdf.setFont('helvetica', 'normal');
    pdf.text('PLANTA DE PRODUCCION', marginX + 50, yPos);
    
    yPos += 8; pdf.line(marginX, yPos, pageWidth - marginX, yPos); yPos += 6;

    pdf.setFont('helvetica', 'bold'); pdf.text('MES', marginX, yPos);
    pdf.setFont('helvetica', 'normal'); pdf.text(this.getMonthName(fechaStr), marginX + 50, yPos);
    
    yPos += 10; pdf.line(marginX, yPos, pageWidth - marginX, yPos); yPos += 8;

    const tableBody = rows.map(r => config.excelCols.map(col => String(r[col.key] !== undefined ? r[col.key] : '')));

    autoTable(pdf, {
      startY: yPos, head: [config.pdfCols], body: tableBody, theme: 'grid',
      headStyles: { fillColor: [255, 128, 0], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center', fontSize: 8, cellPadding: 2 },
      bodyStyles: { fontSize: 7, cellPadding: 2, halign: 'center' },
      styles: { lineColor: [0, 0, 0], lineWidth: 0.1, overflow: 'linebreak' },
      margin: { left: marginX, right: marginX }
    });

    let footerY = (pdf as any).lastAutoTable?.finalY ? (pdf as any).lastAutoTable.finalY + 10 : yPos + 80;
    if (footerY > 180) { pdf.addPage(); footerY = 20; }

    const obs = d.observaciones || d.observaciones_generales || d.recomendaciones || d.medidas_correctivas;
    const obsText = (obs && typeof obs === 'string' && obs.trim() !== '') ? `• ${obs}` : "Sin observaciones registradas.";

    const obsHeight = 25;
    pdf.setDrawColor(0); pdf.setLineWidth(0.3);
    pdf.rect(marginX, footerY, pageWidth - (marginX * 2), obsHeight);
    pdf.setFontSize(8); pdf.setFont('helvetica', 'bold');
    pdf.text('OBSERVACIONES:', marginX + 2, footerY + 5);
    pdf.setFont('helvetica', 'normal');
    const lines = pdf.splitTextToSize(obsText, pageWidth - (marginX * 2) - 4);
    pdf.text(lines, marginX + 2, footerY + 9);

    footerY += obsHeight + 15;
    const sigWidth = 70; const sigHeight = 20;
    const startX = (pageWidth - (sigWidth * 2) - 20) / 2;

    pdf.rect(startX, footerY, sigWidth, sigHeight);
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(8);
    pdf.text('JEFE DE CONTROL DE CALIDAD', startX + (sigWidth / 2), footerY + (sigHeight / 2), { align: 'center' });

    if (this.firmaBase64) {
      try {
        pdf.addImage(this.firmaBase64, 'PNG', startX + 5, footerY + 2, 60, 16);
      } catch (e) { console.warn('Error agregando firma:', e); }
    }

    const fileName = `${config.title.replace(/\s+/g, '_')}_${fechaStr}_${String(record.id).substring(0, 8)}.pdf`;
    pdf.save(fileName);
  }

  // ==================== UTILIDADES ====================
  private async loadLogoFromConfig(): Promise<void> {
    if (this.logoBase64 !== null) return;
    try {
      const config = this.configService.getConfig();
      if (!config.brandLogo) { this.logoBase64 = null; return; }
      const response = await fetch(config.brandLogo);
      const blob = await response.blob();
      const reader = new FileReader();
      await new Promise<void>((resolve) => {
        reader.onloadend = () => { this.logoBase64 = reader.result as string; resolve(); };
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.warn('Error cargando logo:', error);
      this.logoBase64 = null;
    }
  }

  private async loadFirmaFromSupabase(): Promise<void> {
    if (this.firmaBase64 !== null) return;
    try {
      const { data: empleadosData } = await this.getSupabase().from('empleados').select('firma_digital').eq('rol', 'Jefe de Calidad').limit(1);
      if (empleadosData?.[0]?.firma_digital) {
        const response = await fetch(empleadosData[0].firma_digital);
        if (response.ok) {
          const blob = await response.blob();
          this.firmaBase64 = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(blob);
          });
        }
      }
    } catch (e) { 
      console.warn('Error cargando firma:', e); 
      this.firmaBase64 = null;
    }
  }

  private getMonthName(dateInput: any): string {
    const months = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
    let date: Date;
    if (dateInput instanceof Date) date = dateInput;
    else if (typeof dateInput === 'string') date = new Date(dateInput.split('T')[0] + 'T00:00:00');
    else date = new Date();
    
    const monthIndex = date.getMonth();
    if (isNaN(monthIndex) || monthIndex < 0 || monthIndex > 11) return 'MAYO';
    return months[monthIndex];
  }
}