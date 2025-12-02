import { Component, OnInit } from '@angular/core';
import { IonicModule, ToastController } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProduccionService } from '../services/produccion.service';
import { ProduccionRegistro, TIPOS_CULTIVO } from '../models/produccion.model';

@Component({
  selector: 'app-tab3',
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss']
})
export class Tab3Page implements OnInit {
  registros: ProduccionRegistro[] = [];
  registrosFiltrados: ProduccionRegistro[] = [];
  tiposCultivo = TIPOS_CULTIVO;
  
  // Filtros
  fechaInicio = '';
  fechaFin = '';
  tipoCultivoSeleccionado = '';
  busqueda = '';
  
  // Estados
  cargando = true;
  registrosEliminados: Set<string> = new Set();
  
  // Referencias globales para usar en templates
  Math = Math;

  constructor(
    private produccionService: ProduccionService,
    private toastController: ToastController
  ) {
    // Configurar fechas por defecto (último mes)
    this.configurarFechasDefault();
  }

  async ngOnInit() {
    await this.cargarRegistros();
  }

  private configurarFechasDefault() {
    const hoy = new Date();
    const haceUnMes = new Date(hoy.getFullYear(), hoy.getMonth() - 1, hoy.getDate());
    
    this.fechaInicio = haceUnMes.toISOString().split('T')[0];
    this.fechaFin = hoy.toISOString().split('T')[0];
  }

  async cargarRegistros() {
    this.cargando = true;
    try {
      this.registros = await this.produccionService.getRegistros();
      await this.aplicarFiltros();
    } catch (error) {
      console.error('Error cargando registros:', error);
      this.mostrarMensaje('Error al cargar los registros', 'danger');
    } finally {
      this.cargando = false;
    }
  }

  async aplicarFiltros() {
    try {
      let registros = [...this.registros];

      // Filtrar por rango de fechas
      if (this.fechaInicio && this.fechaFin) {
        registros = registros.filter(r => 
          r.fecha >= this.fechaInicio && r.fecha <= this.fechaFin
        );
      }

      // Filtrar por tipo de cultivo
      if (this.tipoCultivoSeleccionado) {
        registros = registros.filter(r => 
          r.tipoCultivo === this.tipoCultivoSeleccionado
        );
      }

      // Filtrar por búsqueda de texto
      if (this.busqueda.trim()) {
        const termino = this.busqueda.toLowerCase().trim();
        registros = registros.filter(r =>
          r.producto.toLowerCase().includes(termino) ||
          r.tipoCultivo.toLowerCase().includes(termino)
        );
      }

      this.registrosFiltrados = registros.sort((a, b) => 
        new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
      );

    } catch (error) {
      console.error('Error aplicando filtros:', error);
      this.mostrarMensaje('Error al filtrar los registros', 'danger');
    }
  }

  async eliminarRegistro(registro: ProduccionRegistro) {
    const alert = await this.toastController.create({
      header: 'Confirmar eliminación',
      message: `¿Estás seguro de que deseas eliminar el registro de ${registro.producto}?`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Eliminar',
          role: 'confirm',
          handler: async () => {
            try {
              await this.produccionService.eliminarRegistro(registro.id!);
              await this.cargarRegistros();
              this.mostrarMensaje('Registro eliminado exitosamente', 'success');
            } catch (error) {
              console.error('Error eliminando registro:', error);
              this.mostrarMensaje('Error al eliminar el registro', 'danger');
            }
          }
        }
      ]
    });

    await alert.present();
  }

  getRegistrosConsecutivosPorMes(): { [key: string]: number } {
    const consecutivos: { [key: string]: number } = {};
    
    this.registrosFiltrados.forEach(registro => {
      const mes = registro.fecha.substring(0, 7); // YYYY-MM
      consecutivos[mes] = (consecutivos[mes] || 0) + 1;
    });
    
    return consecutivos;
  }

  formatearFecha(fecha: string): string {
    return new Date(fecha).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  formatearFechaRegistro(fechaRegistro: string): string {
    return new Date(fechaRegistro).toLocaleDateString('es-ES');
  }

  formatearMoneda(valor: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0
    }).format(valor);
  }

  formatearNumero(valor: number): string {
    return new Intl.NumberFormat('es-CO').format(valor);
  }

  obtenerColorTipoCultivo(tipo: string): string {
    const colores: { [key: string]: string } = {
      'Café': 'warning',
      'Maíz': 'success',
      'Frijol': 'primary',
      'Arroz': 'medium',
      'Caña de Azúcar': 'tertiary',
      'Banano': 'favorite',
      'Papa': 'danger',
      'Yuca': 'orange',
      'Tomate': 'red',
      'Cebolla': 'violet'
    };
    return colores[tipo] || 'medium';
  }

  private async mostrarMensaje(mensaje: string, color: string = 'primary') {
    const toast = await this.toastController.create({
      message: mensaje,
      duration: 3000,
      color: color,
      position: 'bottom'
    });
    await toast.present();
  }

  async limpiarFiltros() {
    this.configurarFechasDefault();
    this.tipoCultivoSeleccionado = '';
    this.busqueda = '';
    await this.aplicarFiltros();
  }

  async refrescar() {
    await this.cargarRegistros();
  }

  getTotalRegistros(): number {
    return this.registrosFiltrados.length;
  }

  getTotalProduccion(): number {
    return this.registrosFiltrados.reduce((sum, r) => sum + r.cantidad, 0);
  }

  getTotalIngresos(): number {
    return this.registrosFiltrados.reduce((sum, r) => sum + r.ingresos, 0);
  }

  getTotalGanancia(): number {
    return this.registrosFiltrados.reduce((sum, r) => sum + (r.ingresos - r.costoTotal), 0);
  }
}