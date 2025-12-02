import { Component, OnInit } from '@angular/core';
import { IonicModule, AlertController } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { Storage } from '@ionic/storage-angular';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-diagnostics',
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
  template: `
    <ion-header>
      <ion-toolbar color="warning">
        <ion-title>Diagnósticos del Sistema</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-card>
        <ion-card-header>
          <ion-card-title>Estado de Conectividad</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <ion-list>
            <ion-item>
              <ion-label>Ionic Storage</ion-label>
              <ion-badge [color]="diagnostics.storageAvailable ? 'success' : 'danger'">
                {{ diagnostics.storageAvailable ? 'Disponible' : 'No Disponible' }}
              </ion-badge>
            </ion-item>
            <ion-item>
              <ion-label>localStorage</ion-label>
              <ion-badge [color]="diagnostics.localStorageAvailable ? 'success' : 'danger'">
                {{ diagnostics.localStorageAvailable ? 'Disponible' : 'No Disponible' }}
              </ion-badge>
            </ion-item>
            <ion-item>
              <ion-label>Usuario Guardado</ion-label>
              <ion-badge [color]="diagnostics.userExists ? 'success' : 'warning'">
                {{ diagnostics.userExists ? 'Sí' : 'No' }}
              </ion-badge>
            </ion-item>
          </ion-list>
        </ion-card-content>
      </ion-card>

      <ion-card>
        <ion-card-header>
          <ion-card-title>Datos de Usuario</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <div *ngIf="diagnostics.userData">
            <p><strong>Usuario:</strong> {{ diagnostics.userData.username }}</p>
            <p><strong>Contraseña:</strong> {{ diagnostics.userData.password }}</p>
            <p><strong>Último acceso:</strong> {{ diagnostics.lastAccess | date:'medium' }}</p>
          </div>
          <div *ngIf="!diagnostics.userData">
            <p color="warning">No se encontraron datos de usuario</p>
          </div>
        </ion-card-content>
      </ion-card>

      <ion-card>
        <ion-card-header>
          <ion-card-title>Productos en Sistema</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <p><strong>Total de productos:</strong> {{ diagnostics.totalProducts }}</p>
          <p><strong>Productos activos:</strong> {{ diagnostics.activeProducts }}</p>
          <p><strong>Última sincronización:</strong> {{ diagnostics.lastSync | date:'medium' }}</p>
        </ion-card-content>
      </ion-card>

      <ion-card>
        <ion-card-header>
          <ion-card-title>Acciones de Diagnóstico</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <ion-button expand="block" color="primary" (click)="runDiagnostics()">
            Ejecutar Diagnósticos Completos
          </ion-button>
          <ion-button expand="block" color="secondary" (click)="clearStorage()">
            Limpiar Todos los Datos
          </ion-button>
          <ion-button expand="block" color="success" (click)="resetToDefaults()">
            Restaurar Valores por Defecto
          </ion-button>
          <ion-button expand="block" color="warning" (click)="exportDiagnostics()">
            Exportar Diagnósticos
          </ion-button>
        </ion-card-content>
      </ion-card>

      <ion-card>
        <ion-card-header>
          <ion-card-title>Logs del Sistema</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <div style="max-height: 300px; overflow-y: auto; font-family: monospace; font-size: 12px;">
            <div *ngFor="let log of systemLogs">
              <span style="color: gray;">{{ log.timestamp | date:'HH:mm:ss' }}</span>
              <span [style.color]="getLogColor(log.level)">{{ log.level }}:</span>
              <span>{{ log.message }}</span>
            </div>
          </div>
          <ion-button expand="block" fill="outline" (click)="clearLogs()">
            Limpiar Logs
          </ion-button>
        </ion-card-content>
      </ion-card>
    </ion-content>
  `
})
export class DiagnosticsPage implements OnInit {
  diagnostics: any = {
    storageAvailable: false,
    localStorageAvailable: false,
    userExists: false,
    userData: null,
    totalProducts: 0,
    activeProducts: 0,
    lastSync: null,
    lastAccess: null
  };

  systemLogs: any[] = [];

  constructor(
    private storage: Storage,
    private alertController: AlertController
  ) {}

  ngOnInit() {
    this.runDiagnostics();
  }

  async runDiagnostics() {
    this.addLog('info', 'Iniciando diagnósticos del sistema...');
    
    try {
      // Verificar Ionic Storage
      this.addLog('info', 'Verificando Ionic Storage...');
      try {
        await this.storage.create();
        this.diagnostics.storageAvailable = true;
        this.addLog('success', 'Ionic Storage disponible');
      } catch (error) {
        this.diagnostics.storageAvailable = false;
        this.addLog('error', `Ionic Storage no disponible: ${error}`);
      }

      // Verificar localStorage
      this.addLog('info', 'Verificando localStorage...');
      try {
        if (typeof localStorage !== 'undefined') {
          this.diagnostics.localStorageAvailable = true;
          this.addLog('success', 'localStorage disponible');
          
          // Verificar productos
          const productos = localStorage.getItem('cafe_productos');
          if (productos) {
            const parsed = JSON.parse(productos);
            this.diagnostics.totalProducts = parsed.length || 0;
            this.diagnostics.activeProducts = parsed.filter((p: any) => p.activo !== false).length;
            this.diagnostics.lastSync = new Date();
            this.addLog('success', `Productos cargados: ${this.diagnostics.totalProducts}`);
          }
        } else {
          this.diagnostics.localStorageAvailable = false;
          this.addLog('error', 'localStorage no disponible');
        }
      } catch (error) {
        this.addLog('error', `Error verificando localStorage: ${error}`);
      }

      // Verificar usuario
      this.addLog('info', 'Verificando datos de usuario...');
      try {
        const user = await this.storage.get('user');
        if (user) {
          this.diagnostics.userExists = true;
          this.diagnostics.userData = user;
          this.diagnostics.lastAccess = new Date();
          this.addLog('success', `Usuario encontrado: ${user.username}`);
        } else {
          this.diagnostics.userExists = false;
          this.addLog('warning', 'No se encontró usuario en storage');
        }
      } catch (error) {
        this.addLog('error', `Error verificando usuario: ${error}`);
      }

      this.addLog('success', 'Diagnósticos completados');
      
    } catch (error) {
      this.addLog('error', `Error general en diagnósticos: ${error}`);
    }
  }

  async clearStorage() {
    const alert = await this.alertController.create({
      header: 'Confirmar',
      message: '¿Estás seguro de que quieres eliminar todos los datos?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: async () => {
            try {
              this.addLog('warning', 'Limpiando todos los datos...');
              await this.storage.clear();
              localStorage.clear();
              sessionStorage.clear();
              this.addLog('success', 'Datos eliminados correctamente');
              this.runDiagnostics();
            } catch (error) {
              this.addLog('error', `Error al limpiar datos: ${error}`);
            }
          }
        }
      ]
    });
    await alert.present();
  }

  async resetToDefaults() {
    try {
      this.addLog('info', 'Restaurando valores por defecto...');
      await this.storage.set('user', { username: 'admin', password: '1234' });
      
      // Restaurar productos de ejemplo
      const productosEjemplo = [
        { id: '1', nombre: 'Café Americano', categoria: 'Bebidas', precio: 3500, activo: true },
        { id: '2', nombre: 'Café Cappuccino', categoria: 'Bebidas', precio: 4500, activo: true },
        { id: '3', nombre: 'Sandwich Club', categoria: 'Comida', precio: 12000, activo: true }
      ];
      
      localStorage.setItem('cafe_productos', JSON.stringify(productosEjemplo));
      
      this.addLog('success', 'Valores por defecto restaurados');
      this.runDiagnostics();
    } catch (error) {
      this.addLog('error', `Error restaurando valores: ${error}`);
    }
  }

  exportDiagnostics() {
    const data = {
      timestamp: new Date().toISOString(),
      diagnostics: this.diagnostics,
      logs: this.systemLogs
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `diagnostics_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    window.URL.revokeObjectURL(url);
    
    this.addLog('success', 'Diagnósticos exportados');
  }

  clearLogs() {
    this.systemLogs = [];
  }

  addLog(level: string, message: string) {
    this.systemLogs.unshift({
      timestamp: new Date(),
      level,
      message
    });
    
    // Mantener solo los últimos 100 logs
    if (this.systemLogs.length > 100) {
      this.systemLogs = this.systemLogs.slice(0, 100);
    }
  }

  getLogColor(level: string): string {
    switch (level) {
      case 'error': return 'red';
      case 'warning': return 'orange';
      case 'success': return 'green';
      case 'info': return 'blue';
      default: return 'black';
    }
  }
}