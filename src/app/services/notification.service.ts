import { Injectable, OnDestroy } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { BehaviorSubject } from 'rxjs';
import { RealtimeChannel } from '@supabase/supabase-js';

export interface Alert {
  id: string;
  plant_id: string;
  checklist_id: string | null;
  format_type: string;
  parameter: string;
  value: number | null;
  min_value: number | null;
  max_value: number | null;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  acknowledged: boolean;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  created_at: string;
  dia?: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService implements OnDestroy {
  private alertsSubject = new BehaviorSubject<Alert[]>([]);
  public alerts$ = this.alertsSubject.asObservable();
  public unreadCount$ = new BehaviorSubject<number>(0);
  
  private realtimeChannel?: RealtimeChannel;
  private pollingInterval?: any;
  private POLLING_TIME = 10000;
  private currentToday = '';

  private formatToRoute: { [key: string]: string } = {
    'SGI-FLD-02': 'limpiezaydesinfeccion',
    'SGI-FVL-06': 'verificacion',
    'SGI-FT-01': 'hornos',
    'SGI-FPH-03': 'higienicas',
    'SGI-FIR-04': 'residuos',
    'SGI-FPC-05': 'plagas',
    'SGI-FCFA-07': 'ph-cloro',
    'SGI-TZP-08': 'devolucion',
    'SGI-FMP-09': 'materia-prima',
    'SGI-FTHR-11': 'temp-hr'
  };

  private persistentFormats = ['SGI-FT-01'];

  constructor(private supabaseService: SupabaseService) {
    this.currentToday = this.obtenerFechaSistema();
    console.log('🔔 NotificationService iniciado. Fecha:', this.currentToday);
  }

  ngOnDestroy() {
    this.stopPolling();
    this.unsubscribeFromAlerts();
  }

  private obtenerFechaSistema(): string {
    const formatter = new Intl.DateTimeFormat('es-CO', {
      timeZone: 'America/Bogota',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    const parts = formatter.formatToParts(new Date());
    const year = parts.find(p => p.type === 'year')?.value || '';
    const month = parts.find(p => p.type === 'month')?.value || '';
    const day = parts.find(p => p.type === 'day')?.value || '';
    return `${year}-${month}-${day}`;
  }

  // ✅ FUNCIÓN CRÍTICA: Genera timestamp ISO válido
  private getValidTimestamp(): string {
    return new Date().toISOString();
  }

  startPolling() {
    this.stopPolling();
    this.getAlerts(50);
    this.pollingInterval = setInterval(() => {
      this.getAlerts(50);
    }, this.POLLING_TIME);
  }

  stopPolling() {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = undefined;
    }
  }

  async cleanupOldAlerts(plantId: string, today: string) {
    try {
      console.log('🧹 Limpiando alertas anteriores a:', today);

      const { data: oldAlerts, error: fetchError } = await this.supabaseService
        .from('alerts')
        .select('id, format_type, dia, acknowledged, created_at')
        .eq('plant_id', plantId)
        .neq('dia', today)
        .eq('acknowledged', false);

      if (fetchError || !oldAlerts || oldAlerts.length === 0) {
        return;
      }

      const alertsToDelete = oldAlerts.filter(alert => {
        const isPersistent = this.persistentFormats.includes(alert.format_type);
        return !isPersistent;
      });

      if (alertsToDelete.length === 0) return;

      console.log(`️ Eliminando ${alertsToDelete.length} alertas antiguas`);

      for (const alert of alertsToDelete) {
        await this.supabaseService
          .from('alerts')
          .delete()
          .eq('id', alert.id);
      }

      console.log('✅ Limpieza completada');
    } catch (error) {
      console.error('❌ Error en cleanupOldAlerts:', error);
    }
  }

  async checkMissingDailyForms(plantId: string, today: string) {
    try {
      console.log('🔍 Verificando formularios faltantes para:', today);
      
      for (const [formatCode, formatName] of Object.entries(this.formatToRoute)) {
        const { data: checklists, error: checkError } = await this.supabaseService
          .from('checklists')
          .select('id')
          .eq('plant_id', plantId)
          .eq('format_type', formatCode)
          .eq('data->>dia', today)
          .limit(1);

        if (checkError) continue;

        if (checklists && checklists.length > 0) {
          const isPersistent = this.persistentFormats.includes(formatCode);
          
          if (!isPersistent) {
            const { data: alertsToUpdate } = await this.supabaseService
              .from('alerts')
              .select('id')
              .eq('plant_id', plantId)
              .eq('format_type', formatCode)
              .eq('parameter', 'falta_diligenciar')
              .eq('dia', today)
              .eq('acknowledged', false);

            if (alertsToUpdate && alertsToUpdate.length > 0) {
              for (const alert of alertsToUpdate) {
                await this.supabaseService
                  .from('alerts')
                  .update({ 
                    acknowledged: true,
                    acknowledged_by: 'system_auto_resolve',
                    acknowledged_at: this.getValidTimestamp()
                  })
                  .eq('id', alert.id);
              }
            }
          }
        } else {
          const { data: existingAlert } = await this.supabaseService
            .from('alerts')
            .select('id')
            .eq('plant_id', plantId)
            .eq('format_type', formatCode)
            .eq('parameter', 'falta_diligenciar')
            .eq('dia', today)
            .eq('acknowledged', false)
            .limit(1);

          if (!existingAlert || existingAlert.length === 0) {
            // ✅ CORRECCIÓN CRÍTICA: Usar timestamp ISO válido
            await this.supabaseService
              .from('alerts')
              .insert({
                plant_id: plantId,
                format_type: formatCode,
                parameter: 'falta_diligenciar',
                dia: today,
                severity: 'warning',
                message: `El formulario de ${formatName} no ha sido diligenciado hoy.`,
                acknowledged: false,
                created_at: this.getValidTimestamp() // ← ISO válido
              });
          }
        }
      }
    } catch (error) {
      console.error('❌ Error en checkMissingDailyForms:', error);
    }
  }

  async getAlerts(limit: number = 50) {
    try {
      const today = this.obtenerFechaSistema();
      const { data: userData } = await this.supabaseService.getSupabase().auth.getUser();
      const plantId = userData?.user?.user_metadata?.['plant_id'] as string | undefined;

      if (this.currentToday !== today) {
        console.log(' Cambio de día detectado');
        if (plantId) {
          await this.cleanupOldAlerts(plantId, today);
        }
        this.currentToday = today;
        this.alertsSubject.next([]);
        this.unreadCount$.next(0);
      }

      // ✅ FILTRO DOBLE: dia = hoy Y created_at >= inicio del día
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const { data: alertsToday, error: errorToday } = await this.supabaseService
        .from('alerts')
        .select('*')
        .eq('dia', today)
        .eq('acknowledged', false)
        .gte('created_at', startOfDay.toISOString())
        .order('created_at', { ascending: false })
        .limit(limit);

      if (errorToday) {
        console.error(' Error obteniendo alertas:', errorToday);
        this.alertsSubject.next([]);
        this.unreadCount$.next(0);
        return [];
      }

      // ✅ VALIDACIÓN: Filtrar alertas con created_at inválido
      const validAlerts = (alertsToday || []).filter(alert => {
        const isValidDate = !isNaN(new Date(alert.created_at).getTime());
        if (!isValidDate) {
          console.warn('⚠️ Alerta con created_at inválido:', alert.id, alert.created_at);
        }
        return isValidDate;
      });

      console.log(`✅ Encontradas ${validAlerts.length} alertas válidas de hoy`);

      this.alertsSubject.next(validAlerts);
      this.updateUnreadCount(validAlerts);
      
      return validAlerts;
    } catch (error) {
      console.error('❌ Error en getAlerts:', error);
      this.alertsSubject.next([]);
      this.unreadCount$.next(0);
      return [];
    }
  }

  async acknowledgeAlert(alertId: string, userId: string) {
    try {
      const { error } = await this.supabaseService
        .from('alerts')
        .update({ 
          acknowledged: true,
          acknowledged_by: userId,
          acknowledged_at: this.getValidTimestamp()
        })
        .eq('id', alertId);

      if (error) throw error;

      const current = this.alertsSubject.getValue();
      const updated = current.filter(a => a.id !== alertId); 
      
      this.alertsSubject.next(updated);
      this.updateUnreadCount(updated);
    } catch (error) {
      console.error('❌ Error reconociendo alerta:', error);
    }
  }

  async acknowledgeAllAlerts(userId: string) {
    try {
      const today = this.obtenerFechaSistema();
      
      const { error } = await this.supabaseService
        .from('alerts')
        .update({ 
          acknowledged: true,
          acknowledged_by: userId,
          acknowledged_at: this.getValidTimestamp()
        })
        .eq('dia', today)
        .eq('acknowledged', false);

      if (error) throw error;

      this.alertsSubject.next([]);
      this.unreadCount$.next(0);
    } catch (error) {
      console.error('❌ Error reconociendo todas las alertas:', error);
    }
  }

  subscribeToAlerts() {
    if (this.realtimeChannel) {
      this.supabaseService.getSupabase().removeChannel(this.realtimeChannel);
    }

    this.realtimeChannel = this.supabaseService
      .getSupabase()
      .channel('alerts-channel')
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'alerts' 
      }, (payload) => {
        const newAlert = payload.new as Alert;
        const today = this.obtenerFechaSistema();
        
        if (newAlert.dia === today && !newAlert.acknowledged) {
          const current = this.alertsSubject.getValue();
          const exists = current.some(a => a.id === newAlert.id);
          
          if (!exists) {
            this.alertsSubject.next([newAlert, ...current]);
            this.updateUnreadCount([newAlert, ...current]);
          }
        }
      })
      .on('postgres_changes', { 
        event: 'UPDATE', 
        schema: 'public', 
        table: 'alerts' 
      }, (payload) => {
        const updatedAlert = payload.new as Alert;
        if (updatedAlert.acknowledged) {
          const current = this.alertsSubject.getValue();
          const updated = current.filter(a => a.id !== updatedAlert.id); 
          this.alertsSubject.next(updated);
          this.updateUnreadCount(updated);
        }
      })
      .on('postgres_changes', { 
        event: 'DELETE', 
        schema: 'public', 
        table: 'alerts' 
      }, (payload) => {
        const current = this.alertsSubject.getValue();
        const updated = current.filter(a => a.id !== payload.old['id']); 
        this.alertsSubject.next(updated);
        this.updateUnreadCount(updated);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          this.stopPolling();
        } else if (status === 'CLOSED' || status === 'TIMED_OUT') {
          this.startPolling();
        }
      });

    return this.realtimeChannel;
  }

  unsubscribeFromAlerts() {
    if (this.realtimeChannel) {
      this.supabaseService.getSupabase().removeChannel(this.realtimeChannel);
      this.realtimeChannel = undefined;
    }
  }

  private updateUnreadCount(alerts: Alert[]) {
    this.unreadCount$.next(alerts.filter(a => !a.acknowledged).length);
  }

  // ✅ PIPE SEGURO PARA FECHAS
  formatAlertDate(dateString: string | null | undefined): string {
    if (!dateString) return 'Sin fecha';
    
    const date = new Date(dateString);
    
    if (isNaN(date.getTime())) {
      console.warn('️ Fecha inválida:', dateString);
      return 'Fecha inválida';
    }
    
    return date.toLocaleString('es-CO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getAlertIcon(severity: string): string {
    const icons: { [key: string]: string } = { 
      'info': 'ℹ️',
      'warning': '⚠️',
      'critical': '🚨'
    };
    return icons[severity] || '🔔';
  }

  getAlertColor(severity: string): string {
    const colors: { [key: string]: string } = {
      'info': 'bg-blue-500/10 text-blue-500 border-blue-500/20',
      'warning': 'bg-amber-500/10 text-amber-500 border-amber-500/20',
      'critical': 'bg-rose-500/10 text-rose-500 border-rose-500/20'
    };
    return colors[severity] || 'bg-gray-500/10 text-gray-500 border-gray-500/20';
  }

  getSeverityLabel(severity: string): string {
    const labels: { [key: string]: string } = { 
      'info': 'Informativa',
      'warning': 'Advertencia',
      'critical': 'Crítica'
    };
    return labels[severity] || severity;
  }

  getFormatRoute(formatType: string): string | null {
    return this.formatToRoute[formatType] || null;
  }

  isPersistentFormat(formatType: string): boolean {
    return this.persistentFormats.includes(formatType);
  }

  async forceReloadAlerts(limit: number = 50) {
    return await this.getAlerts(limit);
  }
}