import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './guards/auth-guard';
import { LoginGuard } from './guards/login.guard';

const routes: Routes = [
  // ✅ Landing Page como ruta raíz (URL: localhost:4200)
  {
    path: '',
    loadChildren: () => import('./pages/landing/landing.module').then(m => m.LandingPageModule)
  },

  // ✅ Rutas públicas con LoginGuard
  {
    path: 'login',
    loadChildren: () => import('./pages/login/login.module').then(m => m.LoginPageModule),
    canActivate: [LoginGuard]
  },
  {
    path: 'register',
    loadChildren: () => import('./pages/register/register.module').then(m => m.RegisterPageModule),
    canActivate: [LoginGuard]
  },
  {
    path: 'forgot-password',
    loadChildren: () => import('./pages/forgot-password/forgot-password.module').then(m => m.ForgotPasswordPageModule),
    canActivate: [LoginGuard]
  },

  // ✅ Rutas protegidas con AuthGuard
  {
    path: 'pages/home',
    loadChildren: () => import('./pages/home/home.module').then(m => m.HomePageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'pages/empleados',
    loadChildren: () => import('./pages/empleados/empleados.module').then(m => m.EmpleadosPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'pages/dashboard',
    loadChildren: () => import('./pages/dashboard/dashboard.module').then(m => m.DashboardPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'pages/limpiezaydesinfeccion',
    loadChildren: () => import('./pages/formulario-dinamico/formulario-dinamico.module').then(m => m.FormularioDinamicoPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'pages/hornos',
    loadChildren: () => import('./pages/formulario-dinamico/formulario-dinamico.module').then(m => m.FormularioDinamicoPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'pages/verificacion',
    loadChildren: () => import('./pages/formulario-dinamico/formulario-dinamico.module').then(m => m.FormularioDinamicoPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'pages/higienicas',
    loadChildren: () => import('./pages/formulario-dinamico/formulario-dinamico.module').then(m => m.FormularioDinamicoPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'pages/residuos',
    loadChildren: () => import('./pages/formulario-dinamico/formulario-dinamico.module').then(m => m.FormularioDinamicoPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'pages/plagas',
    loadChildren: () => import('./pages/formulario-dinamico/formulario-dinamico.module').then(m => m.FormularioDinamicoPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'pages/ph-cloro',
    loadChildren: () => import('./pages/formulario-dinamico/formulario-dinamico.module').then(m => m.FormularioDinamicoPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'pages/devolucion',
    loadChildren: () => import('./pages/formulario-dinamico/formulario-dinamico.module').then(m => m.FormularioDinamicoPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'pages/materia-prima',
    loadChildren: () => import('./pages/formulario-dinamico/formulario-dinamico.module').then(m => m.FormularioDinamicoPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'pages/temp-hr',
    loadChildren: () => import('./pages/formulario-dinamico/formulario-dinamico.module').then(m => m.FormularioDinamicoPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'pages/profile',
    loadChildren: () => import('./pages/profile/profile.module').then(m => m.ProfilePageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'pages/settings',
    loadChildren: () => import('./pages/settings/settings.module').then(m => m.SettingsPageModule),
    canActivate: [AuthGuard]
  },

  // ✅ Ruta comodín: redirige a la raíz (landing)
  {
    path: '**',
    redirectTo: ''
  }
];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })
  ],
  exports: [RouterModule]
})
export class AppRoutingModule {}