import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-landing',
  templateUrl: './landing.page.html',
  styleUrls: ['./landing.page.scss'],
  standalone: false
})
export class LandingPage implements OnInit {
  currentYear = new Date().getFullYear();

  features = [
    {
      icon: '📋',
      title: '10 Formatos Especializados',
      description: 'Registros listos para usar, adaptados a la industria alimentaria.'
    },
    {
      icon: '📊',
      title: 'DashBoard en Tiempo Real',
      description: 'Monitorea y analiza tus procesos desde cualquier lugar.'
    },
    {
      icon: '🔔',
      title: 'Alertas Inteligentes',
      description: 'Recibe notificaciones automáticas sobre riesgos y vencimientos.'
    },
    {
      icon: '👥',
      title: 'Gestión de Empleados',
      description: 'Controla accesos y capacitaciones de tu personal.'
    },
    {
      icon: '✅',
      title: 'Acceso Multiplataforma',
      description: 'Desde cualquier dispositivo, siempre disponible.'
    },
    {
      icon: '🔒',
      title: 'Seguridad y Trazabilidad',
      description: 'Registra cada acción y garantiza la integridad de tus datos.'
    }
  ];

  processSteps = [
    { icon: '📝', title: 'Registra', subtitle: 'tus procesos' },
    { icon: '✓', title: 'Verifica', subtitle: 'el cumplimiento' },
    { icon: '📊', title: 'Analiza', subtitle: 'los resultados' },
    { icon: '🏆', title: 'Mejora', subtitle: 'continuamente' }
  ];

  benefits = [
    {
      icon: '⚡',
      title: 'Reportes en tiempo real',
      description: 'Visualiza métricas clave al instante.'
    },
    {
      icon: '🎯',
      title: 'Reducción de riesgos',
      description: 'Identifica y mitiga problemas antes de que ocurran.'
    },
    {
      icon: '📈',
      title: 'Cumplimiento normativo garantizado',
      description: 'Cumple con HACCP, BPM y normativas de inocuidad.'
    },
    {
      icon: '🛡️',
      title: 'Mayor confianza de tus clientes',
      description: 'Demuestra calidad y transparencia en cada proceso.'
    }
  ];

  testimonials = [
    {
      name: 'María González',
      role: 'Gerente de Calidad',
      quote: 'Con INOVAQ360 mejoramos nuestro control de calidad y reducimos riesgos.'
    },
    {
      name: 'Carlos Méndez',
      role: 'Director de Planta',
      quote: 'Una herramienta intuitiva y muy completa. ¡Excelente soporte!'
    },
    {
      name: 'Ana Torres',
      role: 'Jefa de Producción',
      quote: 'Nos ha permitido cumplir con normativas de forma más sencilla.'
    }
  ];

  stats = [
    { number: '10', label: 'Formatos Digitales' },
    { number: '24/7', label: 'Acceso Seguro' },
    { number: '100%', label: 'Trazabilidad' },
    { number: '0', label: 'Papel (Cero)' }
  ];

  constructor(private router: Router) {}

  ngOnInit() {}

  goToLogin() {
    this.router.navigate(['/login']);
  }

  scrollToSection(sectionId: string) {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // Helper para clases de cards de features
  getFeatureCardClass(index: number): string {
    const classes = ['feature-card-blue', 'feature-card-blue', 'feature-card-orange', 
                     'feature-card-blue', 'feature-card-green', 'feature-card-orange'];
    return classes[index] || 'feature-card-blue';
  }

  getFeatureIconBg(index: number): string {
    const classes = ['icon-bg-blue', 'icon-bg-blue', 'icon-bg-orange', 
                     'icon-bg-blue', 'icon-bg-green', 'icon-bg-orange'];
    return classes[index] || 'icon-bg-blue';
  }

  getStepIconBg(index: number): string {
    const classes = ['step-icon-blue', 'step-icon-green', 'step-icon-indigo', 'step-icon-amber'];
    return classes[index] || 'step-icon-blue';
  }
}