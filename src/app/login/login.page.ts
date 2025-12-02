import { Component } from '@angular/core';
import { NavController } from '@ionic/angular';
import { Router } from '@angular/router';
import { Storage } from '@ionic/storage-angular';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
})
export class LoginPage {
  username: string = '';
  password: string = '';
  isLoading: boolean = false;

  constructor(
    private navCtrl: NavController,
    private storage: Storage,
    private router: Router
  ) {
    this.initializeCredentials();
  }

  private async initializeCredentials(): Promise<void> {
    try {
      // Crear storage de forma simple
      await this.storage.create();
      
      // Verificar si ya existe usuario
      const user = await this.storage.get('user');
      
      if (!user) {
        // Crear usuario por defecto
        await this.storage.set('user', { 
          username: 'admin', 
          password: '1234' 
        });
      }
      
      // Autocompletar para facilitar el login
      this.fillDefaultCredentials();
      
    } catch (error) {
      console.error('[LOGIN] ❌ Error inicializando:', error);
      // Continuar de todos modos
    }
  }

  async ionViewWillEnter() {
    console.log('[LOGIN] 🔄 Página de login cargada');
    
    // Asegurar que el usuario existe
    try {
      const user = await this.storage.get('user');
      if (!user) {
        await this.storage.set('user', { username: 'admin', password: '1234' });
        console.log('[LOGIN] ✅ Usuario por defecto creado');
      }
    } catch (error) {
      console.error('[LOGIN] ❌ Error verificando usuario:', error);
    }
  }

  async login() {
    if (this.isLoading) {
      console.log('[LOGIN] ⏸️ Login ya en proceso, ignorando...');
      return;
    }
    
    this.isLoading = true;
    console.log('[LOGIN] 🔐 Iniciando login...');
    
    try {
      // Validar inputs con sanitización básica
      const cleanUsername = this.sanitizeInput(this.username);
      const cleanPassword = this.sanitizeInput(this.password);
      
      if (!cleanUsername || !cleanPassword) {
        this.showUserMessage('Por favor ingresa usuario y contraseña válidos');
        return;
      }
      
      // Verificar longitud mínima (seguridad)
      if (cleanUsername.length < 2 || cleanPassword.length < 2) {
        this.showUserMessage('Las credenciales son muy cortas');
        return;
      }
      
      // Obtener usuario del storage con timeout
      const user = await this.getUserWithTimeout(3000);
      
      if (!user) {
        this.showUserMessage('Error: No se pudieron cargar las credenciales. Reinicia la aplicación.');
        return;
      }
      
      // Validar credenciales (SIMPLIFICADO Y SEGURO)
      const isValid = this.validateCredentials(cleanUsername, cleanPassword, user);
      
      if (isValid) {
        console.log('[LOGIN] ✅ Login exitoso');
        
        // Guardar timestamp de último login para auditoría
        await this.storage.set('lastLogin', new Date().toISOString());
        
        await this.navigateToTabs();
      } else {
        console.log('[LOGIN] ❌ Credenciales incorrectas');
        this.showUserMessage('Usuario o contraseña incorrectos');
      }
      
    } catch (error) {
      console.error('[LOGIN] ❌ Error durante login:', error);
      this.showUserMessage('Error interno. Intenta nuevamente.');
    } finally {
      this.isLoading = false;
    }
  }

  private validateCredentials(inputUsername: string, inputPassword: string, storedUser: any): boolean {
    try {
      // Parsear usuario almacenado
      const user = typeof storedUser === 'string' ? JSON.parse(storedUser) : storedUser;
      
      const storedUsername = user.username || '';
      const storedPassword = user.password || '';
      
      // Validación simple y directa
      const usernameMatch = inputUsername.trim() === storedUsername.trim();
      const passwordMatch = inputPassword.trim() === storedPassword.trim();
      
      const isValid = usernameMatch && passwordMatch;
      
      console.log('[LOGIN] 🔍 Validación:', {
        input: { username: inputUsername, password: inputPassword },
        stored: { username: storedUsername, password: storedPassword },
        result: isValid
      });
      
      return isValid;
      
    } catch (error) {
      console.error('[LOGIN] ❌ Error en validación:', error);
      return false;
    }
  }

  // Función para autocompletar credenciales
  fillDefaultCredentials(): void {
    this.username = 'admin';
    this.password = '1234';
  }

  // === OPTIMIZACIONES DE SEGURIDAD Y RENDIMIENTO ===

  private sanitizeInput(input: string): string {
    if (!input) return '';
    // Remover espacios extra y caracteres potencialmente peligrosos
    return input
      .trim()
      .replace(/[<>\"']/g, '') // Remover caracteres HTML peligrosos
      .substring(0, 50); // Limitar longitud
  }

  private showUserMessage(message: string): void {
    // Usar alert por simplicidad, pero en producción usar toast o modal
    alert(message);
  }

  private async getUserWithTimeout(timeout: number = 3000): Promise<any> {
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error('Timeout obteniendo usuario'));
      }, timeout);

      this.storage.get('user')
        .then(user => {
          clearTimeout(timeoutId);
          resolve(user);
        })
        .catch(error => {
          clearTimeout(timeoutId);
          reject(error);
        });
    });
  }

  private async navigateToTabs(): Promise<void> {
    console.log('[LOGIN] 🧭 === INICIANDO NAVEGACIÓN A TABS ===');
    
    try {
      // === DIAGNÓSTICO COMPLETO ===
      console.log('[LOGIN] 📋 Estado inicial:', {
        router: this.router ? '✅ Disponible' : '❌ No disponible',
        navCtrl: this.navCtrl ? '✅ Disponible' : '❌ No disponible',
        currentUrl: window.location.href,
        routerUrl: this.router ? this.router.url : 'N/A'
      });
      
      // === MÉTODO 1: Angular Router ===
      console.log('[LOGIN] 🎯 Intentando navegación con Angular Router...');
      if (this.router && typeof this.router.navigateByUrl === 'function') {
        console.log('[LOGIN] 📍 Navegando a: /tabs');
        const routerResult = await this.router.navigateByUrl('/tabs');
        console.log('[LOGIN] ✅ Router resultado:', routerResult);
        
        if (routerResult) {
          console.log('[LOGIN] 🎉 Navegación exitosa con Router');
          return;
        } else {
          console.log('[LOGIN] ⚠️ Router retornó false - navegación fallida');
        }
      } else {
        console.log('[LOGIN] ❌ Router no disponible o método no existe');
      }
      
      // === MÉTODO 2: NavController ===
      console.log('[LOGIN] 🎯 Intentando navegación con NavController...');
      if (this.navCtrl && typeof this.navCtrl.navigateRoot === 'function') {
        console.log('[LOGIN] 📍 Navegando a: /tabs con NavCtrl');
        const navResult = await this.navCtrl.navigateRoot('/tabs');
        console.log('[LOGIN] ✅ NavCtrl resultado:', navResult);
        
        if (navResult) {
          console.log('[LOGIN] 🎉 Navegación exitosa con NavCtrl');
          return;
        } else {
          console.log('[LOGIN] ⚠️ NavCtrl retornó false - navegación fallida');
        }
      } else {
        console.log('[LOGIN] ❌ NavController no disponible o método no existe');
      }
      
      // === MÉTODO 3: URL directa (fallback) ===
      console.log('[LOGIN] 🎯 Intentando navegación directa...');
      window.location.href = '/tabs';
      console.log('[LOGIN] ⚠️ Navegación directa ejecutada (reload)');
      return;
      
    } catch (error) {
      console.error('[LOGIN] 💥 === ERROR CRÍTICO EN NAVEGACIÓN ===');
      console.error('[LOGIN] ❌ Error navegando:', error);
      console.error('[LOGIN] 🔍 Stack trace:', error instanceof Error ? error.stack : 'Stack no disponible');
      console.error('[LOGIN] 📊 Estado en el momento del error:', {
        router: this.router,
        navCtrl: this.navCtrl,
        currentLocation: window.location.href,
        timestamp: new Date().toISOString()
      });
      
      // Mostrar error detallado al usuario
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      this.showUserMessage(`Error de navegación: ${errorMessage}. La aplicación se recargará.`);
      
      // Forzar recargo como último recurso
      setTimeout(() => {
        console.log('[LOGIN] 🔄 Forzando recargo...');
        window.location.reload();
      }, 2000);
      
      throw error;
    }
  }
}