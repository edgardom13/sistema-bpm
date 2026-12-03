import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { SupabaseService } from './supabase.service';
import { User, Session } from '@supabase/supabase-js';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private user: User | null = null;
  private session: Session | null = null;

  constructor(
    private supabaseService: SupabaseService,
    private router: Router
  ) {
    // ✅ CAMBIO CLAVE: Escuchar los cambios de autenticación de Supabase
    this.initAuthListener();
  }

  private initAuthListener() {
    // 1. Escuchar cambios en tiempo real (login, logout, refresh de token)
    this.supabaseService.getSupabase().auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        this.session = session;
        this.user = session?.user ?? null;
      } else if (event === 'SIGNED_OUT') {
        this.session = null;
        this.user = null;
        this.router.navigate(['/login']);
      }
    });

    // 2. Verificar sesión inicial al cargar la app
    this.supabaseService.getSupabase().auth.getSession().then(({ data: { session } }) => {
      this.session = session;
      this.user = session?.user ?? null;
    });
  }

  async login(email: string, password: string) {
    try {
      const { data, error } = await this.supabaseService.signIn(email, password);
      if (error) throw error;
      
      // ✅ Ya no guardamos nada en localStorage. 
      // El listener onAuthStateChange actualizará this.user automáticamente.
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async signUp(email: string, password: string, name: string, role: string, plantId?: string) {
    try {
      const { data: authData, error: authError } = await this.supabaseService.signUp(email, password, {
        data: { name, role }
      });
      
      if (authError) throw authError;
      if (!authData.user) throw new Error('No se pudo crear el usuario en Auth');
      
      // Verificar si el perfil ya fue creado por un trigger de la base de datos
      const { data: existingProfile } = await this.supabaseService
        .from('user_profiles')
        .select('*')
        .eq('id', authData.user.id)
        .single();
      
      if (!existingProfile) {
        const { error: profileError } = await this.supabaseService
          .from('user_profiles')
          .insert({
            id: authData.user.id,
            full_name: name,
            role: role,
            plant_id: plantId || null,
            active: true
          });
        
        if (profileError) throw profileError;
      }
      
      return { data: authData, error: null };
    } catch (error: any) {
      console.error('❌ Error en signUp:', error);
      return { data: null, error };
    }
  }

  async logout() {
    await this.supabaseService.signOut();
    // ✅ No necesitamos borrar localStorage manualmente, Supabase lo hace
    this.user = null;
    this.session = null;
    this.router.navigate(['/login']);
  }

  // ✅ Ahora verificamos el estado en memoria, no en localStorage
  isAuthenticated(): boolean {
    return this.user !== null;
  }

  getCurrentUser(): User | null {
    return this.user;
  }

  // Método útil para obtener el rol directamente del perfil si lo necesitas
  async getUserRole(): Promise<string | null> {
    if (!this.user) return null;
    
    const { data, error } = await this.supabaseService
      .from('user_profiles')
      .select('role')
      .eq('id', this.user.id)
      .single();

    if (error || !data) return null;
    return data.role;
  }
}