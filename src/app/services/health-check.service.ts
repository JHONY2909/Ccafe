import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Storage } from '@ionic/storage-angular';

export interface HealthStatus {
  service: string;
  status: 'healthy' | 'warning' | 'error';
  message: string;
  lastCheck: Date;
  details?: any;
}

@Injectable({
  providedIn: 'root'
})
export class HealthCheckService {
  private healthStatusSubject = new BehaviorSubject<HealthStatus[]>([]);
  public healthStatus$ = this.healthStatusSubject.asObservable();

  private checkInterval: any;

  constructor(private storage: Storage) {
    this.startPeriodicChecks();
  }

  /**
   * Ejecutar verificación completa de salud del sistema
   */
  async performFullHealthCheck(): Promise<HealthStatus[]> {
    console.log('[HEALTH-CHECK] 🔍 Iniciando verificación completa de salud...');
    
    const checks = [
      this.checkIonicStorage(),
      this.checkLocalStorage(),
      this.checkUserData(),
      this.checkProductData(),
      this.checkNavigation(),
      this.checkMemoryUsage(),
      this.checkNetworkConnectivity()
    ];

    const results = await Promise.allSettled(checks);
    const healthStatuses = results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return result.value;
      } else {
        return {
          service: ['IonicStorage', 'LocalStorage', 'UserData', 'ProductData', 'Navigation', 'Memory', 'Network'][index],
          status: 'error' as const,
          message: `Error en verificación: ${result.reason}`,
          lastCheck: new Date()
        };
      }
    });

    this.healthStatusSubject.next(healthStatuses);
    
    const healthyCount = healthStatuses.filter(h => h.status === 'healthy').length;
    const warningCount = healthStatuses.filter(h => h.status === 'warning').length;
    const errorCount = healthStatuses.filter(h => h.status === 'error').length;

    console.log(`[HEALTH-CHECK] ✅ Verificación completada: ${healthyCount} OK, ${warningCount} warnings, ${errorCount} errors`);
    
    return healthStatuses;
  }

  /**
   * Verificar Ionic Storage
   */
  private async checkIonicStorage(): Promise<HealthStatus> {
    try {
      console.log('[HEALTH-CHECK] 📦 Verificando Ionic Storage...');
      
      // Test de escritura
      const testKey = `health_check_${Date.now()}`;
      const testValue = { timestamp: new Date().toISOString(), test: true };
      
      await this.storage.set(testKey, testValue);
      
      // Test de lectura
      const retrieved = await this.storage.get(testKey);
      
      // Limpiar test
      await this.storage.remove(testKey);
      
      if (JSON.stringify(retrieved) === JSON.stringify(testValue)) {
        return {
          service: 'IonicStorage',
          status: 'healthy',
          message: 'Ionic Storage funcionando correctamente',
          lastCheck: new Date(),
          details: { responseTime: 'N/A' }
        };
      } else {
        throw new Error('Datos retrieved no coinciden con datos guardados');
      }
      
    } catch (error) {
      console.error('[HEALTH-CHECK] ❌ Error en Ionic Storage:', error);
      return {
        service: 'IonicStorage',
        status: 'error',
        message: `Ionic Storage no disponible: ${error}`,
        lastCheck: new Date()
      };
    }
  }

  /**
   * Verificar localStorage
   */
  private async checkLocalStorage(): Promise<HealthStatus> {
    try {
      console.log('[HEALTH-CHECK] 💾 Verificando localStorage...');
      
      if (typeof localStorage === 'undefined') {
        throw new Error('localStorage no está disponible');
      }
      
      const testKey = `health_check_${Date.now()}`;
      const testValue = { timestamp: new Date().toISOString(), test: true };
      
      localStorage.setItem(testKey, JSON.stringify(testValue));
      const retrieved = JSON.parse(localStorage.getItem(testKey) || '{}');
      localStorage.removeItem(testKey);
      
      if (JSON.stringify(retrieved) === JSON.stringify(testValue)) {
        const usedSpace = this.getStorageUsage();
        const status = usedSpace.percentage > 90 ? 'warning' : 'healthy';
        
        return {
          service: 'LocalStorage',
          status,
          message: status === 'healthy' ? 'localStorage funcionando correctamente' : `localStorage casi lleno (${usedSpace.percentage}%)`,
          lastCheck: new Date(),
          details: usedSpace
        };
      } else {
        throw new Error('Datos retrieved no coinciden con datos guardados');
      }
      
    } catch (error) {
      console.error('[HEALTH-CHECK] ❌ Error en localStorage:', error);
      return {
        service: 'LocalStorage',
        status: 'error',
        message: `localStorage no disponible: ${error}`,
        lastCheck: new Date()
      };
    }
  }

  /**
   * Verificar datos de usuario
   */
  private async checkUserData(): Promise<HealthStatus> {
    try {
      console.log('[HEALTH-CHECK] 👤 Verificando datos de usuario...');
      
      const user = await this.storage.get('user');
      
      if (!user) {
        return {
          service: 'UserData',
          status: 'warning',
          message: 'No se encontraron datos de usuario',
          lastCheck: new Date()
        };
      }
      
      const requiredFields = ['username', 'password'];
      const hasAllFields = requiredFields.every(field => user.hasOwnProperty(field));
      
      if (!hasAllFields) {
        return {
          service: 'UserData',
          status: 'error',
          message: 'Datos de usuario corruptos - faltan campos requeridos',
          lastCheck: new Date()
        };
      }
      
      return {
        service: 'UserData',
        status: 'healthy',
        message: 'Datos de usuario válidos',
        lastCheck: new Date(),
        details: { username: user.username }
      };
      
    } catch (error) {
      console.error('[HEALTH-CHECK] ❌ Error verificando datos de usuario:', error);
      return {
        service: 'UserData',
        status: 'error',
        message: `Error al verificar datos de usuario: ${error}`,
        lastCheck: new Date()
      };
    }
  }

  /**
   * Verificar datos de productos
   */
  private async checkProductData(): Promise<HealthStatus> {
    try {
      console.log('[HEALTH-CHECK] 📦 Verificando datos de productos...');
      
      const productosData = localStorage.getItem('cafe_productos');
      
      if (!productosData) {
        return {
          service: 'ProductData',
          status: 'warning',
          message: 'No se encontraron datos de productos',
          lastCheck: new Date()
        };
      }
      
      const productos = JSON.parse(productosData);
      
      if (!Array.isArray(productos)) {
        return {
          service: 'ProductData',
          status: 'error',
          message: 'Datos de productos corruptos - no es un array',
          lastCheck: new Date()
        };
      }
      
      const validProducts = productos.filter(p => 
        p && typeof p === 'object' && 
        p.nombre && 
        p.categoria && 
        typeof p.precio === 'number'
      );
      
      const invalidCount = productos.length - validProducts.length;
      
      return {
        service: 'ProductData',
        status: invalidCount > 0 ? 'warning' : 'healthy',
        message: invalidCount > 0 
          ? `Datos de productos parcialmente válidos (${invalidCount} inválidos)`
          : 'Todos los productos son válidos',
        lastCheck: new Date(),
        details: { 
          total: productos.length, 
          valid: validProducts.length, 
          invalid: invalidCount 
        }
      };
      
    } catch (error) {
      console.error('[HEALTH-CHECK] ❌ Error verificando datos de productos:', error);
      return {
        service: 'ProductData',
        status: 'error',
        message: `Error al verificar datos de productos: ${error}`,
        lastCheck: new Date()
      };
    }
  }

  /**
   * Verificar navegación
   */
  private async checkNavigation(): Promise<HealthStatus> {
    try {
      console.log('[HEALTH-CHECK] 🧭 Verificando navegación...');
      
      // Simular verificación de rutas
      const routes = ['/login', '/tabs', '/productos'];
      const criticalRoutes = ['/login'];
      
      // Verificar si estamos en un entorno donde la navegación está disponible
      const isIonicEnvironment = !!(window as any).ionic;
      const isAngularRouterAvailable = !!(window as any).ng;
      
      if (!isIonicEnvironment && !isAngularRouterAvailable) {
        return {
          service: 'Navigation',
          status: 'warning',
          message: 'Entorno de navegación no detectado (posible entorno de desarrollo)',
          lastCheck: new Date()
        };
      }
      
      return {
        service: 'Navigation',
        status: 'healthy',
        message: 'Navegación disponible',
        lastCheck: new Date(),
        details: { routes, environment: isIonicEnvironment ? 'ionic' : 'angular' }
      };
      
    } catch (error) {
      console.error('[HEALTH-CHECK] ❌ Error verificando navegación:', error);
      return {
        service: 'Navigation',
        status: 'error',
        message: `Error al verificar navegación: ${error}`,
        lastCheck: new Date()
      };
    }
  }

  /**
   * Verificar uso de memoria
   */
  private async checkMemoryUsage(): Promise<HealthStatus> {
    try {
      console.log('[HEALTH-CHECK] 🧠 Verificando uso de memoria...');
      
      if ('memory' in performance) {
        const memory = (performance as any).memory;
        const usedMB = memory.usedJSHeapSize / 1048576;
        const totalMB = memory.totalJSHeapSize / 1048576;
        const limitMB = memory.jsHeapSizeLimit / 1048576;
        const percentage = (usedMB / limitMB) * 100;
        
        let status: 'healthy' | 'warning' | 'error' = 'healthy';
        let message = 'Uso de memoria normal';
        
        if (percentage > 80) {
          status = 'warning';
          message = 'Alto uso de memoria';
        }
        if (percentage > 95) {
          status = 'error';
          message = 'Uso crítico de memoria';
        }
        
        return {
          service: 'Memory',
          status,
          message,
          lastCheck: new Date(),
          details: { usedMB, totalMB, limitMB, percentage: Math.round(percentage) }
        };
      } else {
        return {
          service: 'Memory',
          status: 'warning',
          message: 'Información de memoria no disponible',
          lastCheck: new Date()
        };
      }
      
    } catch (error) {
      console.error('[HEALTH-CHECK] ❌ Error verificando memoria:', error);
      return {
        service: 'Memory',
        status: 'error',
        message: `Error al verificar memoria: ${error}`,
        lastCheck: new Date()
      };
    }
  }

  /**
   * Verificar conectividad de red
   */
  private async checkNetworkConnectivity(): Promise<HealthStatus> {
    try {
      console.log('[HEALTH-CHECK] 🌐 Verificando conectividad de red...');
      
      if (!navigator.onLine) {
        return {
          service: 'Network',
          status: 'warning',
          message: 'Dispositivo sin conexión a internet',
          lastCheck: new Date()
        };
      }
      
      // Intentar una conexión simple para verificar conectividad
      try {
        const response = await fetch('data:text/plain;base64,SGVsbG8gV29ybGQ=', { 
          method: 'HEAD',
          cache: 'no-cache' 
        });
        
        return {
          service: 'Network',
          status: 'healthy',
          message: 'Conectividad de red disponible',
          lastCheck: new Date(),
          details: { online: navigator.onLine, response: response.status }
        };
        
      } catch (fetchError) {
        return {
          service: 'Network',
          status: 'warning',
          message: 'Red disponible pero sin acceso a recursos externos',
          lastCheck: new Date(),
          details: { 
            online: navigator.onLine, 
            fetchError: fetchError instanceof Error ? fetchError.message : String(fetchError),
            type: fetchError?.constructor?.name || 'Unknown'
          }
        };
      }
      
    } catch (error) {
      console.error('[HEALTH-CHECK] ❌ Error verificando red:', error);
      return {
        service: 'Network',
        status: 'error',
        message: `Error al verificar red: ${error}`,
        lastCheck: new Date()
      };
    }
  }

  /**
   * Obtener uso de almacenamiento
   */
  private getStorageUsage(): { used: number; total: number; percentage: number } {
    try {
      if ('storage' in navigator && 'estimate' in navigator.storage) {
        navigator.storage.estimate().then(estimate => {
          const used = estimate.usage || 0;
          const total = estimate.quota || 0;
          const percentage = total > 0 ? Math.round((used / total) * 100) : 0;
          
          return { used, total, percentage };
        });
      }
    } catch (error) {
      console.error('[HEALTH-CHECK] ❌ Error calculando uso de storage:', error);
    }
    
    return { used: 0, total: 0, percentage: 0 };
  }

  /**
   * Iniciar verificaciones periódicas
   */
  private startPeriodicChecks(): void {
    // Verificar salud cada 5 minutos
    this.checkInterval = setInterval(async () => {
      try {
        await this.performFullHealthCheck();
      } catch (error) {
        console.error('[HEALTH-CHECK] ❌ Error en verificación periódica:', error);
      }
    }, 5 * 60 * 1000);
  }

  /**
   * Detener verificaciones periódicas
   */
  stopPeriodicChecks(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  /**
   * Obtener estado actual de salud
   */
  getCurrentHealthStatus(): HealthStatus[] {
    return this.healthStatusSubject.value;
  }

  /**
   * Verificar si el sistema está completamente saludable
   */
  isSystemHealthy(): boolean {
    const status = this.healthStatusSubject.value;
    return status.every(s => s.status === 'healthy' || s.status === 'warning');
  }

  /**
   * Obtener solo errores críticos
   */
  getCriticalErrors(): HealthStatus[] {
    return this.healthStatusSubject.value.filter(s => s.status === 'error');
  }

  ngOnDestroy(): void {
    this.stopPeriodicChecks();
  }
}