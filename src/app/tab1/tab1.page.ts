import { Component, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { IonicModule, NavController } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import Chart from 'chart.js/auto';
import { ProduccionService } from '../services/produccion.service';
import { ResumenMensual, EstadisticasCultivo } from '../models/produccion.model';
import { Storage } from '@ionic/storage-angular';

@Component({
  selector: 'app-tab1',
  standalone: true,
  imports: [IonicModule, CommonModule],
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss']
})
export class Tab1Page implements OnInit, AfterViewInit {
  @ViewChild('produccionChart') produccionChartRef!: ElementRef;
  @ViewChild('ingresosChart') ingresosChartRef!: ElementRef;
  @ViewChild('cultivosChart') cultivosChartRef!: ElementRef;

  resumenActual: ResumenMensual | null = null;
  estadisticasCultivos: EstadisticasCultivo[] = [];
  cargando = true;
  error: string | null = null;

  constructor(private produccionService: ProduccionService, private navController: NavController, private storage: Storage) {}

  async ngOnInit() {
    await this.cargarDatos();
  }

  // Navegar al tab de registro
  irARegistro() {
    // Ionic tabs navigation - tab2 es el índice 1 (tab1=0, tab2=1, tab3=2)
    this.navController.navigateForward('/tabs/tab2');
  }

  ngAfterViewInit() {
    setTimeout(() => {
      this.renderizarGraficos();
    }, 100);
  }

  private async cargarDatos() {
    try {
      this.cargando = true;
      this.error = null;

      // Generar datos demo si no existen
      await this.produccionService.generarDatosDemo();

      // Cargar resumen del mes actual
      const hoy = new Date();
      this.resumenActual = await this.produccionService.getResumenMensual(hoy.getFullYear(), hoy.getMonth() + 1);

      // Cargar estadísticas por cultivos
      this.estadisticasCultivos = await this.produccionService.getEstadisticasCultivos();

    } catch (err) {
      this.error = 'Error al cargar los datos: ' + (err as Error).message;
      console.error('Error cargando datos:', err);
    } finally {
      this.cargando = false;
    }
  }

  private renderizarGraficos() {
    this.renderGraficoProduccion();
    this.renderGraficoIngresos();
    this.renderGraficoCultivos();
  }

  private async renderGraficoProduccion() {
    if (!this.produccionChartRef) return;

    const datos = await this.produccionService.getDatosGraficos();
    
    new Chart(this.produccionChartRef.nativeElement, {
      type: 'line',
      data: {
        labels: datos.meses.map(mes => this.formatMes(mes)),
        datasets: [{
          label: 'Producción (kg)',
          data: datos.producciones,
          borderColor: '#28a745',
          backgroundColor: 'rgba(40, 167, 69, 0.1)',
          tension: 0.4,
          fill: true
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: true,
            text: 'Producción Mensual (Últimos 6 meses)'
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: 'Cantidad (kg)'
            }
          }
        }
      }
    });
  }

  private async renderGraficoIngresos() {
    if (!this.ingresosChartRef) return;

    const datos = await this.produccionService.getDatosGraficos();
    
    new Chart(this.ingresosChartRef.nativeElement, {
      type: 'bar',
      data: {
        labels: datos.meses.map(mes => this.formatMes(mes)),
        datasets: [{
          label: 'Ingresos ($)',
          data: datos.ingresos,
          backgroundColor: '#007bff',
          borderColor: '#007bff',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: true,
            text: 'Ingresos Mensuales (Últimos 6 meses)'
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: 'Valor ($)'
            }
          }
        }
      }
    });
  }

  private async renderGraficoCultivos() {
    if (!this.cultivosChartRef) return;

    const estadisticas = await this.produccionService.getEstadisticasCultivos();
    
    new Chart(this.cultivosChartRef.nativeElement, {
      type: 'doughnut',
      data: {
        labels: estadisticas.map(e => e.cultivo),
        datasets: [{
          data: estadisticas.map(e => e.totalIngresos),
          backgroundColor: [
            '#28a745', '#007bff', '#ffc107', '#dc3545', '#6f42c1',
            '#fd7e14', '#20c997', '#e83e8c', '#6c757d', '#343a40'
          ]
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: true,
            text: 'Distribución por Cultivo (% Ingresos)'
          },
          legend: {
            position: 'bottom'
          }
        }
      }
    });
  }

  formatMes(mesStr: string): string {
    const [año, mes] = mesStr.split('-');
    const fecha = new Date(parseInt(año), parseInt(mes) - 1);
    return fecha.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' });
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

  async recargar() {
    await this.cargarDatos();
    setTimeout(() => {
      this.renderizarGraficos();
    }, 100);
  }

  async cerrarSesion() {
    try {
      // Limpiar el storage
      await this.storage.clear();
      
      // Navegar al login
      this.navController.navigateRoot('/login');
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
      // Aún si hay error, intentar navegar al login
      this.navController.navigateRoot('/login');
    }
  }
}