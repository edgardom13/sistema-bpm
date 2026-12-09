import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './guards/auth-guard'; // ✅ NUEVO
import { LoginGuard } from './guards/login.guard'; // ✅ NUEVO
import { RootGuard } from './guards/root.guard';   // ✅ NUEVO

const routes: Routes = [
  // ✅ Ruta raíz: decide dinámicamente a dónde ir según sesión
  {
    path: '',
    pathMatch: 'full',
    canActivate: [RootGuard],
    children: [] // children vacío, el guard hace la redirección
  },
  
  // ✅ Rutas públicas con LoginGuard (evita que autenticados vean login)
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
  
  // ✅ Rutas protegidas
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
  
  // ✅ Ruta comodín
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