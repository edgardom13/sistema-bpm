import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class RootGuard {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  async canActivate(): Promise<boolean | UrlTree> {
    const isValid = await this.authService.checkAuthStatus();

    if (isValid) {
      return this.router.createUrlTree(['/pages/home']);
    }

    return this.router.createUrlTree(['/login']);
  }
}