import { Component, OnInit } from '@angular/core';
import { ConfigService, ThemeConfig } from '../../services/config.service';
import { SupabaseService } from '../../services/supabase.service';
import { ToastController } from '@ionic/angular';

@Component({
  selector: 'app-settings',
  templateUrl: './settings.page.html',
  styleUrls: ['./settings.page.scss'],
  standalone: false
})
export class SettingsPage implements OnInit {
  config!: ThemeConfig;
  uploadingLogo = false;

  constructor(
    public configService: ConfigService,
    private supabaseService: SupabaseService,
    private toastCtrl: ToastController
  ) {}

  ngOnInit() {
    this.syncConfig();
    this.loadPlantFromDatabase(); // 👈 Llamada dentro del ciclo de vida
  }

  private syncConfig() {
    this.config = { ...this.configService.getConfig() };
    if (!this.config.brandLogo) this.config.brandLogo = '';
    if (!this.config.companyName) this.config.companyName = 'INOVAQ 360';
    if (!this.config.establishmentName) this.config.establishmentName = 'Control de Calidad';
  }

  onFieldChange(property: keyof ThemeConfig, value: string) {
    this.configService.updateConfig({ [property]: value } as Partial<ThemeConfig>);
    this.syncConfig();
  }

  setLightMode() {
    this.configService.updateConfig({ darkMode: false });
    this.syncConfig();
    this.showToast('Modo Claro activado', 'success');
  }

  setDarkMode() {
    this.configService.updateConfig({ darkMode: true, preset: 'oscuro-profesional' });
    this.syncConfig();
    this.showToast('Modo Oscuro Profesional activado', 'success');
  }

  resetConfig() {
    this.configService.resetToDefault();
    this.syncConfig();
    this.showToast('Configuración restablecida', 'success');
  }

  async onLogoUpload(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      this.showToast('La imagen supera el límite de 2 MB.', 'error');
      input.value = '';
      return;
    }

    const isImage = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg)$/i.test(file.name);
    if (!isImage) {
      this.showToast('Selecciona un archivo de imagen válido.', 'error');
      input.value = '';
      return;
    }

    this.uploadingLogo = true;

    try {
      const rawExt = file.name.split('.').pop()?.toLowerCase() || 'png';
      const safeExt = rawExt.replace(/[^a-z0-9]/g, '') || 'png';
      const fileName = `logo-${Date.now()}.${safeExt}`;
      const filePath = `brand/${fileName}`;

      const { error: uploadError } = await this.supabaseService.storage
        .from('logos')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true,
          contentType: file.type || `image/${safeExt}`
        });

      if (uploadError) throw uploadError;

      const { data: urlData } = this.supabaseService.storage
        .from('logos')
        .getPublicUrl(filePath);

      const publicUrl = `${urlData.publicUrl}?t=${Date.now()}`;
      this.configService.updateConfig({ brandLogo: publicUrl });
      this.syncConfig();
      this.showToast('Imagen actualizada correctamente', 'success');
    } catch (error: any) {
      console.error('Error subiendo imagen:', error);
      this.showToast('No se pudo subir la imagen: ' + (error?.message || 'Error desconocido'), 'error');
    } finally {
      this.uploadingLogo = false;
      input.value = '';
    }
  }

  async removeLogo() {
    const currentLogo = this.config.brandLogo;

    if (currentLogo && currentLogo.includes('/storage/v1/object/public/logos/')) {
      try {
        const cleanUrl = currentLogo.split('?')[0];
        const parts = cleanUrl.split('/storage/v1/object/public/logos/');
        if (parts[1]) {
          await this.supabaseService.storage.from('logos').remove([parts[1]]);
        }
      } catch (error) {
        console.error('Error eliminando imagen en Storage:', error);
      }
    }

    this.configService.updateConfig({ brandLogo: '' });
    this.syncConfig();
    this.showToast('Imagen eliminada', 'success');
  }

  async showToast(message: string, color: 'success' | 'error') {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2200,
      position: 'top',
      color
    });
    await toast.present();
  }

  // 👇 MOVIDO DENTRO DE LA CLASE
  private async loadPlantFromDatabase() {
    try {
      const client = (this.supabaseService as any).client || (this.supabaseService as any).supabase;
      if (!client) return;

      const { data: authData } = await client.auth.getUser();
      const userId = authData?.user?.id;
      if (!userId) return;

      const { data: profile, error: profileError } = await client
        .from('user_profiles')
        .select('plant_id')
        .eq('id', userId)
        .single();

      if (profileError || !profile?.plant_id) return;

      const { data: plant, error: plantError } = await client
        .from('plants')
        .select('name, establishment')
        .eq('id', profile.plant_id)
        .single();

      if (plantError || !plant) return;

      this.configService.updateConfig({
        companyName: plant.name || this.config.companyName,
        establishmentName: plant.establishment || this.config.establishmentName
      });
      this.syncConfig();
    } catch (err) {
      console.error('Error cargando planta desde BD:', err);
    }
  }

  fontScale = 100;
  private readonly fontScaleStorageKey = 'inovaq360_font_scale';

  loadFontScale() {
    const saved = Number(localStorage.getItem(this.fontScaleStorageKey));
    if (!Number.isNaN(saved) && saved >= 90 && saved <= 135) {
      this.fontScale = saved;
    } else {
      this.fontScale = 100;
    }
    this.applyFontScale(this.fontScale);
  }

  onFontScaleChange(value: number) {
    const clamped = Math.min(135, Math.max(90, Number(value) || 100));
    this.fontScale = clamped;
    localStorage.setItem(this.fontScaleStorageKey, String(this.fontScale));
    this.applyFontScale(this.fontScale);
  }

  increaseFontScale() {
    this.onFontScaleChange(this.fontScale + 5);
  }

  decreaseFontScale() {
    this.onFontScaleChange(this.fontScale - 5);
  }

  private applyFontScale(scale: number) {
    document.documentElement.style.setProperty('--font-scale', String(scale / 100));
    document.documentElement.style.fontSize = `${(16 * scale) / 100}px`;
  }
} // 👈 Cierre de la clase