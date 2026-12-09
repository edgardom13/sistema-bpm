import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class LoginGuard {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  async canActivate(): Promise<boolean | UrlTree> {
    const isValid = await this.authService.checkAuthStatus();

    // ✅ Si ya está autenticado, redirigir a home
    if (isValid) {
      console.log('🏠 LoginGuard: Usuario ya autenticado, redirigiendo a /pages/home');
      return this.router.createUrlTree(['/pages/home']);
    }

    // Si NO está autenticado, permitir ver el login
    return true;
  }
}