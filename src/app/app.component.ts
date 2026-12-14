import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { MenuController } from '@ionic/angular';
import { Router, NavigationEnd } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { AuthService } from './services/auth.service';
import { SupabaseService } from './services/supabase.service';
import { NotificationService, Alert } from './services/notification.service';
import { ConfigService } from './services/config.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent implements OnInit, OnDestroy {
  isLoggedIn = false;
  mostrarLayoutDashboard = false;
  userName = 'Usuario';
  userEmail = '';
  userRole = 'Supervisor CC';
  userInitials = 'U';
  userAvatarUrl = '';
  currentDate = '';
  showFormatosControl = false;
  isSidebarCollapsed = false;

  brandLogo = '';

  alerts: Alert[] = [];
  unreadCount = 0;
  showAlerts = false;
  private currentUser: any = null;
  private alertsSubscription?: Subscription;
  private realtimeChannel: any = null;
  private authSubscription?: Subscription;
  private routerSubscription?: Subscription;
  private supabaseAuthListener: any = null;

  constructor(
    private menuCtrl: MenuController,
    private router: Router,
    private authService: AuthService,
    private supabaseService: SupabaseService,
    public notificationService: NotificationService,
    public configService: ConfigService
  ) {
    this.actualizarFecha();

    this.configService.config$.subscribe((config) => {
      this.brandLogo = config.brandLogo || '';
      setTimeout(() => this.forceSidebarUpdate(), 50);
    });

    this.routerSubscription = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => {
        this.evaluarLayoutDashboard();
      });

    this.authSubscription = this.authService.getAuthState().subscribe(isAuth => {
      this.isLoggedIn = isAuth;
      this.evaluarLayoutDashboard();
      if (isAuth) {
        this.cargarInfoUsuario();
      } else {
        this.limpiarDatosUsuario();
      }
    });
  }

  private evaluarLayoutDashboard() {
    const urlActual = (this.router.url || window.location.pathname || '').split('?')[0];
    const rutasPublicas = ['/', '/login', '/register', '/forgot-password'];
    this.mostrarLayoutDashboard = this.isLoggedIn && !rutasPublicas.includes(urlActual);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    const target = event.target as HTMLElement;

    if (target.closest('ion-menu nav a') || target.closest('ion-menu .px-2 a')) {
      this.menuCtrl.close();
    }

    const alertsContainer = document.getElementById('alerts-container');
    if (this.showAlerts && alertsContainer && !alertsContainer.contains(target)) {
      this.showAlerts = false;
    }
  }

  async ngOnInit() {
    const { data: { session } } = await this.supabaseService.getSupabase().auth.getSession();
    this.isLoggedIn = !!session;
    this.evaluarLayoutDashboard();

    if (this.isLoggedIn) {
      await this.cargarInfoUsuario();
    }

    const { data: listener } = this.supabaseService.getSupabase().auth.onAuthStateChange(async (_event, currentSession) => {
      this.isLoggedIn = !!currentSession;
      this.evaluarLayoutDashboard();
      if (this.isLoggedIn) {
        await this.cargarInfoUsuario();
      } else {
        this.limpiarDatosUsuario();
      }
    });
    this.supabaseAuthListener = listener;

    this.notificationService.startPolling();
    this.suscribirseAlertasTiempoReal();

    const savedScale = Number(localStorage.getItem('inovaq360_font_scale'));
    if (!Number.isNaN(savedScale) && savedScale >= 90 && savedScale <= 135) {
      document.documentElement.style.setProperty('--font-scale', String(savedScale / 100));
      document.documentElement.style.fontSize = `${(16 * savedScale) / 100}px`;
    }
  }

  toggleFormatosControl() {
    this.showFormatosControl = !this.showFormatosControl;
  }

  async toggleSidebar() {
    if (window.innerWidth >= 992) {
      this.isSidebarCollapsed = !this.isSidebarCollapsed;
      setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
      }, 300);
      return;
    }

    await this.menuCtrl.toggle();
  }

  ngOnDestroy() {
    this.limpiarSuscripciones();
    this.notificationService.stopPolling();
  }

  toggleDarkMode() {
    const current = this.configService.getConfig();
    this.configService.updateConfig({ darkMode: !current.darkMode });
  }

  private limpiarSuscripciones() {
    if (this.alertsSubscription) {
      this.alertsSubscription.unsubscribe();
    }
    if (this.authSubscription) {
      this.authSubscription.unsubscribe();
    }
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
    if (this.supabaseAuthListener?.subscription) {
      this.supabaseAuthListener.subscription.unsubscribe();
    }
    this.notificationService.unsubscribeFromAlerts();
  }

  private obtenerFechaColombia(): string {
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

  async cargarInfoUsuario() {
    try {
      let user = this.authService.getCurrentUser();

      if (!user) {
        const { data } = await this.supabaseService.getSupabase().auth.getUser();
        user = data?.user || null;
      }

      if (!user) {
        return;
      }

      this.currentUser = user;
      this.userName = user.user_metadata?.['name'] || user.email?.split('@')[0] || 'Usuario';
      this.userEmail = user.email || '';
      this.userRole = user.user_metadata?.['role'] || 'Supervisor CC';
      this.userAvatarUrl = user.user_metadata?.['avatar_url'] || '';

      const nameParts = this.userName.split(' ');
      if (nameParts.length >= 2) {
        this.userInitials = (nameParts[0][0] + nameParts[1][0]).toUpperCase();
      } else {
        this.userInitials = this.userName.substring(0, 2).toUpperCase();
      }

      const config = this.configService.getConfig();
      this.brandLogo = config.brandLogo || '';

      await this.cargarAlertas();
      this.suscribirseAlertasTiempoReal();

      const hoy = this.obtenerFechaColombia();
      const plantId = '00000000-0000-0000-0000-000000000001';

      await this.notificationService.checkMissingDailyForms(plantId, hoy);
      await this.cargarAlertas();
    } catch (error) {
      console.error('Error cargando info usuario:', error);
    }
  }

  async cargarAlertas() {
    try {
      this.alerts = await this.notificationService.getAlerts(50);
      this.unreadCount = this.alerts.filter(a => !a.acknowledged).length;
    } catch (error) {
      console.error('❌ Error cargando alertas:', error);
      this.alerts = [];
      this.unreadCount = 0;
    }
  }

  private suscribirseAlertasTiempoReal() {
    if (this.alertsSubscription) {
      this.alertsSubscription.unsubscribe();
    }

    this.alertsSubscription = this.notificationService.alerts$.subscribe(alerts => {
      this.alerts = alerts;
      this.unreadCount = alerts.filter(a => !a.acknowledged).length;
    });

    this.realtimeChannel = this.notificationService.subscribeToAlerts();
  }

  async alertaClic(alert: Alert) {
    if (!alert.acknowledged && this.currentUser) {
      await this.notificationService.acknowledgeAlert(alert.id, this.currentUser.id);
    }
    this.showAlerts = false;
    this.redirigirSegunFormato(alert);
  }

  async cerrarAlertaSinRedirigir(event: Event, alert: Alert) {
    event.stopPropagation();
    if (!alert.acknowledged && this.currentUser) {
      await this.notificationService.acknowledgeAlert(alert.id, this.currentUser.id);
    }
  }

  getCurrentDateForUrl(): string {
    return this.obtenerFechaColombia();
  }

  private redirigirSegunFormato(alert: Alert) {
    const routeSlug = this.notificationService.getFormatRoute(alert.format_type);

    if (routeSlug) {
      this.router.navigate([`/pages/${routeSlug}`], { queryParams: { date: this.getCurrentDateForUrl() } });
    } else {
      this.router.navigate(['/pages/dashboard']);
    }
  }

  async reconocerTodas() {
    if (this.currentUser) {
      await this.notificationService.acknowledgeAllAlerts(this.currentUser.id);
      await this.cargarAlertas();
    }
  }

  toggleAlertas() {
    this.showAlerts = !this.showAlerts;
  }

  actualizarFecha() {
    const hoy = new Date();
    const opciones = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' } as const;
    this.currentDate = hoy.toLocaleDateString('es-ES', opciones);
    this.currentDate = this.currentDate.charAt(0).toUpperCase() + this.currentDate.slice(1);
  }

  private limpiarDatosUsuario() {
    this.currentUser = null;
    this.userName = 'Usuario';
    this.userEmail = '';
    this.userRole = 'Supervisor CC';
    this.userInitials = 'U';
    this.userAvatarUrl = '';
    this.alerts = [];
    this.unreadCount = 0;
    this.showAlerts = false;
    this.isSidebarCollapsed = false;
    this.evaluarLayoutDashboard();
  }

  async logout() {
    try {
      this.limpiarSuscripciones();
      await this.authService.logout();

      this.isLoggedIn = false;
      this.mostrarLayoutDashboard = false;
      this.currentUser = null;
      this.userName = '';
      this.userEmail = '';
      this.userRole = '';
      this.userInitials = '';
      this.userAvatarUrl = '';
      this.brandLogo = '';
      this.alerts = [];
      this.unreadCount = 0;
      this.showAlerts = false;
      this.showFormatosControl = false;
      this.isSidebarCollapsed = false;

      await this.router.navigateByUrl('/login', { replaceUrl: true });
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
      this.isLoggedIn = false;
      this.mostrarLayoutDashboard = false;
      this.userName = '';
      this.userRole = '';
      this.userInitials = '';
    }
  }

  getTimeAgo(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (seconds < 60) return 'Ahora';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `Hace ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `Hace ${hours} h`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `Hace ${days} día${days > 1 ? 's' : ''}`;
    return date.toLocaleDateString('es-ES');
  }

  onMenuHover(event: MouseEvent, isEnter: boolean) {
    const element = event.currentTarget as HTMLElement;
    if (isEnter) {
      element.style.backgroundColor = 'var(--sidebar-hover)';
      element.style.color = 'var(--color-primary)';
    } else {
      if (!element.classList.contains('active-menu-item')) {
        element.style.backgroundColor = '';
        element.style.color = 'var(--sidebar-text)';
      }
    }
  }

  onHoverColor(event: Event, color: string) {
    const el = event.currentTarget as HTMLElement;
    if (el && !el.classList.contains('active-menu-item')) {
      el.style.color = color;
    }
  }

  onLeaveColor(event: Event, defaultColor: string) {
    const el = event.currentTarget as HTMLElement;
    if (el && !el.classList.contains('active-menu-item')) {
      el.style.color = defaultColor;
    }
  }

  onHoverBorder(event: Event, color: string) {
    const el = event.currentTarget as HTMLElement;
    if (el) el.style.borderColor = color;
  }

  onLeaveBorder(event: Event, defaultColor: string) {
    const el = event.currentTarget as HTMLElement;
    if (el) el.style.borderColor = defaultColor;
  }

  onHoverBg(event: Event, color: string) {
    const el = event.currentTarget as HTMLElement;
    if (el && !el.classList.contains('active-menu-item')) {
      el.style.backgroundColor = color;
    }
  }

  onLeaveBg(event: Event) {
    const el = event.currentTarget as HTMLElement;
    if (el && !el.classList.contains('active-menu-item')) {
      el.style.backgroundColor = '';
    }
  }

  onMenuEnter(event: Event) {
    const el = event.currentTarget as HTMLElement;
    if (el && !el.classList.contains('active-menu-item')) {
      el.style.backgroundColor = 'var(--sidebar-hover)';
      el.style.color = 'var(--color-primary)';
    }
  }

  onMenuLeave(event: Event) {
    const el = event.currentTarget as HTMLElement;
    if (el && !el.classList.contains('active-menu-item')) {
      el.style.backgroundColor = '';
      el.style.color = 'var(--sidebar-text)';
    }
  }

  forceSidebarUpdate() {
    const menuItems = document.querySelectorAll('nav a[routerLink]');
    menuItems.forEach(link => {
      const el = link as HTMLElement;
      el.style.backgroundColor = '';
      el.style.color = '';
      void el.offsetWidth;
    });
  }

  
}