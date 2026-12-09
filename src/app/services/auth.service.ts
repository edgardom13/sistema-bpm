import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { SupabaseService } from './supabase.service';
import { User, Session } from '@supabase/supabase-js';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private authState$ = new BehaviorSubject<boolean>(false);
  private user: User | null = null;
  private session: Session | null = null;
  private authReady = false;

  constructor(
    private supabaseService: SupabaseService,
    private router: Router
  ) {
    this.initAuthListener();
  }

  private initAuthListener() {
    const supabase = this.supabaseService.getSupabase();

    // Cargar sesión inicial
    supabase.auth.getSession().then(({ data: { session } }) => {
      console.log('🔍 INITIAL_SESSION - Session:', session);
      this.session = session;
      this.user = session?.user ?? null;
      this.authState$.next(!!this.user);
      this.authReady = true;
      console.log('🟢 Sesión inicial:', this.user?.email || 'Ninguna');
    });

    // Escuchar cambios
    supabase.auth.onAuthStateChange((event, session) => {
      console.log('🔔 Auth event:', event, 'User:', session?.user?.email);
      
      this.session = session;
      this.user = session?.user ?? null;
      this.authState$.next(!!this.user);
      this.authReady = true;

      // ✅ SOLO redirigir si es SIGNED_OUT explícito
      if (event === 'SIGNED_OUT') {
        console.log('🚪 SIGNED_OUT detectado, redirigiendo a login');
        this.router.navigate(['/login']);
      }
    });
  }

  getAuthState() {
    return this.authState$.asObservable();
  }

  async checkAuthStatus(): Promise<boolean> {
    console.log('🔒 checkAuthStatus llamado - user:', this.user?.email, 'ready:', this.authReady);

    // Si ya tenemos usuario y está listo
    if (this.user && this.authReady) {
      console.log('✅ Usuario en memoria válido');
      return true;
    }

    // Esperar a que el listener se inicialice (máx 3 segundos)
    const maxWait = 3000;
    const startTime = Date.now();
    
    while (!this.authReady && Date.now() - startTime < maxWait) {
      await new Promise(resolve => setTimeout(resolve, 50));
    }

    console.log('⏳ Espera completada - user:', this.user?.email);

    if (this.user) {
      return true;
    }

    // Última validación contra el servidor
    try {
      const { data, error } = await this.supabaseService
        .getSupabase()
        .auth.getUser();

      console.log('🔍 getUser() result - error:', error, 'user:', data?.user?.email);

      if (error || !data.user) {
        console.log('❌ No hay usuario válido');
        this.user = null;
        this.session = null;
        this.authState$.next(false);
        return false;
      }

      this.user = data.user;
      this.authState$.next(true);
      console.log('✅ Usuario válido del servidor:', this.user.email);
      return true;
    } catch (err) {
      console.error('Error en checkAuthStatus:', err);
      return false;
    }
  }

  isAuthenticated(): boolean {
    return this.user !== null;
  }

  getCurrentUser(): User | null {
    return this.user;
  }

  async login(email: string, password: string) {
    console.log('🔑 Intentando login con:', email);
    
    try {
      const { data, error } = await this.supabaseService.signIn(email, password);
      
      if (error) {
        console.error('❌ Error en login:', error);
        throw error;
      }
      
      console.log('✅ Login exitoso:', data.user?.email);
      this.user = data.user;
      this.session = data.session;
      this.authState$.next(true);
      
      return { success: true };
    } catch (error: any) {
      console.error('❌ Login falló:', error.message);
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
      console.error('Error en signUp:', error);
      return { data: null, error };
    }
  }

  async logout() {
  console.log('🚪 AuthService.logout()');
  try {
    await this.supabaseService.getSupabase().auth.signOut();
  } catch (e) {
    console.warn('signOut error (ignorado):', e);
  }
  
  // ✅ Limpiar estado en memoria
  this.user = null;
  this.session = null;
  
  // ✅ Emitir que NO está autenticado (esto actualiza isLoggedIn en AppComponent)
  this.authState$.next(false);
  
  // ✅ Redirigir a login
  this.router.navigate(['/login']);
}

  async getUserRole(): Promise<string | null> {
    if (!this.user) return null;
    const { data, error } = await this.supabaseService
      .from('user_profiles')
      .select('role')
      .eq('id', this.user.id)
      .single();
    return error || !data ? null : data.role;
  }
}