import { Component, OnInit } from '@angular/core';
import { AlertController, LoadingController } from '@ionic/angular';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { Producto, ProductoFilter, ProductoSort, CATEGORIAS_PRODUCTO } from '../models/producto.model';
import { ProductoService } from '../services/producto.service';
import { Router } from '@angular/router';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-productos',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, RouterModule],
  templateUrl: './productos.page.html',
  styleUrls: ['./productos.page.scss']
})
export class ProductosPage implements OnInit {
  productos$!: Observable<{productos: Producto[], total: number, pagina: number, totalPaginas: number}>;
  productos: Producto[] = [];
  categorias = CATEGORIAS_PRODUCTO;
  opcionesOrdenamiento = this.productoService.getOpcionesOrdenamiento();
  mostrarEstadisticas = false;
  mostrarPaginacion = true;
  estadisticas: any = {};
  paginaActual = 1;
  totalPaginas = 1;
  
  filtro: ProductoFilter = {
    searchText: '',
    categoria: 'Todas'
  };

  ordenamiento: ProductoSort = {
    campo: 'nombre',
    direccion: 'asc'
  };

  constructor(
    private productoService: ProductoService,
    private alertController: AlertController,
    private loadingController: LoadingController,
    private router: Router
  ) {
    this.inicializarProductos();
  }

  /**
   * Función auxiliar para obtener keys de objeto en templates
   */
  get objectKeys() {
    return Object.keys;
  }

  ngOnInit() {
    console.log('[PRODUCTOS-PAGE] 🚀 Iniciando página de productos');
    this.cargarProductos();
    this.cargarEstadisticas();
  }

  /**
   * Inicializar observable de productos
   */
  private inicializarProductos() {
    this.productos$ = this.productoService.obtenerProductosFiltradosOrdenadosYPaginados(
      this.filtro, 
      this.ordenamiento, 
      this.paginaActual
    );
    
    // Suscribirse para obtener los datos de paginación
    this.productos$.subscribe(resultado => {
      this.productos = resultado.productos;
      this.paginaActual = resultado.pagina;
      this.totalPaginas = resultado.totalPaginas;
      console.log(`[PRODUCTOS-PAGE] 📄 Página ${this.paginaActual}/${this.totalPaginas} cargada con ${this.productos.length} productos`);
    });
  }

  /**
   * Cargar productos con filtros aplicados
   */
  cargarProductos() {
    console.log('[PRODUCTOS-PAGE] 🔄 Cargando productos con filtros:', this.filtro, 'y ordenamiento:', this.ordenamiento, 'página:', this.paginaActual);
    this.productos$ = this.productoService.obtenerProductosFiltradosOrdenadosYPaginados(
      this.filtro, 
      this.ordenamiento, 
      this.paginaActual
    );
    
    // Suscribirse para obtener los datos de paginación
    this.productos$.subscribe(resultado => {
      this.productos = resultado.productos;
      this.paginaActual = resultado.pagina;
      this.totalPaginas = resultado.totalPaginas;
      console.log(`[PRODUCTOS-PAGE] 📄 Página ${this.paginaActual}/${this.totalPaginas} cargada con ${this.productos.length} productos`);
    });
  }

  /**
   * Cargar estadísticas
   */
  cargarEstadisticas() {
    this.productoService.obtenerEstadisticas().subscribe({
      next: (stats) => {
        this.estadisticas = stats;
        console.log('[PRODUCTOS-PAGE] 📊 Estadísticas cargadas:', stats);
      },
      error: (error) => {
        console.error('[PRODUCTOS-PAGE] ❌ Error al cargar estadísticas:', error);
      }
    });
  }

  /**
   * Manejar búsqueda de texto
   */
  onSearchText(event: any) {
    this.filtro.searchText = event.detail.value;
    this.cargarProductos();
  }

  /**
   * Manejar cambio de categoría
   */
  onCategoriaChange(event: any) {
    this.filtro.categoria = event.detail.value;
    this.cargarProductos();
  }

  /**
   * Limpiar filtros
   */
  limpiarFiltros() {
    this.filtro = {
      searchText: '',
      categoria: 'Todas'
    };
    this.cargarProductos();
  }

  /**
   * Navegar a formulario de nuevo producto
   */
  async nuevoProducto() {
    this.router.navigate(['/productos/form']);
  }

  /**
   * Navegar a formulario de edición
   */
  editarProducto(producto: Producto) {
    this.router.navigate(['/productos/form', producto.id]);
  }

  /**
   * Confirmar y eliminar producto
   */
  async eliminarProducto(producto: Producto) {
    const alert = await this.alertController.create({
      header: 'Confirmar eliminación',
      message: `¿Estás seguro de eliminar el producto "${producto.nombre}"?`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel',
          cssClass: 'secondary'
        },
        {
          text: 'Eliminar',
          role: 'destructive',
          cssClass: 'danger',
          handler: () => {
            this.confirmarEliminacion(producto);
          }
        }
      ]
    });

    await alert.present();
  }

  /**
   * Ejecutar eliminación después de confirmación
   */
  private async confirmarEliminacion(producto: Producto) {
    const loading = await this.loadingController.create({
      message: 'Eliminando producto...'
    });
    await loading.present();

    this.productoService.eliminarProducto(producto.id!).subscribe({
      next: (eliminado) => {
        loading.dismiss();
        if (eliminado) {
          this.mostrarMensaje('Producto eliminado correctamente');
        } else {
          this.mostrarMensaje('Error al eliminar el producto', 'error');
        }
      },
      error: (error) => {
        loading.dismiss();
        this.mostrarMensaje('Error al eliminar el producto', 'error');
      }
    });
  }

  /**
   * Mostrar mensaje de confirmación o error
   */
  private async mostrarMensaje(mensaje: string, tipo: 'success' | 'error' = 'success') {
    const alert = await this.alertController.create({
      header: tipo === 'success' ? 'Éxito' : 'Error',
      message: mensaje,
      buttons: ['OK']
    });

    await alert.present();
  }

  /**
   * Formatear precio como moneda
   */
  formatearPrecio(precio: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0
    }).format(precio);
  }

  /**
   * Refrescar lista de productos
   */
  doRefresh(event: any) {
    this.cargarProductos();
    
    setTimeout(() => {
      event.target.complete();
    }, 1000);
  }

  /**
   * Track by function para optimizar ngFor
   */
  trackByProductoId(index: number, producto: Producto): string {
    return producto.id || index.toString();
  }

  /**
   * Manejar cambio de ordenamiento
   */
  onOrdenamientoChange(event: any) {
    const valor = event.detail.value as ProductoSort;
    console.log('[PRODUCTOS-PAGE] 🔄 Cambiando ordenamiento a:', valor);
    this.ordenamiento = valor;
    this.cargarProductos();
  }

  /**
   * Alternar ordenamiento por el mismo campo
   */
  alternarOrdenamiento(campo: string) {
    if (this.ordenamiento.campo === campo) {
      this.ordenamiento.direccion = this.ordenamiento.direccion === 'asc' ? 'desc' : 'asc';
      console.log('[PRODUCTOS-PAGE] 🔄 Alternando dirección:', this.ordenamiento);
    } else {
      this.ordenamiento = { campo: campo as any, direccion: 'asc' };
      console.log('[PRODUCTOS-PAGE] 🔄 Nuevo campo de ordenamiento:', this.ordenamiento);
    }
    this.cargarProductos();
  }

  /**
   * Obtener icono para el ordenamiento
   */
  getIconoOrdenamiento(campo: string): string {
    if (this.ordenamiento.campo !== campo) {
      return 'swap-vertical-outline';
    }
    return this.ordenamiento.direccion === 'asc' ? 'arrow-up-outline' : 'arrow-down-outline';
  }

  /**
   * Exportar productos
   */
  async exportarProductos() {
    try {
      const jsonData = this.productoService.exportarProductos();
      const blob = new Blob([jsonData], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `productos_${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      window.URL.revokeObjectURL(url);
      
      this.mostrarMensaje('Productos exportados correctamente');
      console.log('[PRODUCTOS-PAGE] ✅ Productos exportados');
    } catch (error) {
      console.error('[PRODUCTOS-PAGE] ❌ Error al exportar productos:', error);
      this.mostrarMensaje('Error al exportar productos', 'error');
    }
  }

  /**
   * Importar productos
   */
  async importarProductos() {
    try {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      
      input.onchange = async (event) => {
        const file = (event.target as HTMLInputElement).files?.[0];
        if (!file) return;

        const text = await file.text();
        
        const loading = await this.loadingController.create({
          message: 'Importando productos...'
        });
        await loading.present();

        this.productoService.importarProductos(text).subscribe({
          next: (exito) => {
            loading.dismiss();
            if (exito) {
              this.mostrarMensaje('Productos importados correctamente');
              this.cargarProductos();
              this.cargarEstadisticas();
              console.log('[PRODUCTOS-PAGE] ✅ Productos importados exitosamente');
            } else {
              this.mostrarMensaje('Error al importar productos', 'error');
            }
          },
          error: (error) => {
            loading.dismiss();
            console.error('[PRODUCTOS-PAGE] ❌ Error en importación:', error);
            this.mostrarMensaje('Error al importar productos', 'error');
          }
        });
      };

      input.click();
    } catch (error) {
      console.error('[PRODUCTOS-PAGE] ❌ Error al importar productos:', error);
      this.mostrarMensaje('Error al importar productos', 'error');
    }
  }

  /**
   * Toggle mostrar/ocultar estadísticas
   */
  toggleEstadisticas() {
    this.mostrarEstadisticas = !this.mostrarEstadisticas;
    console.log('[PRODUCTOS-PAGE] 📊 Estadísticas visibles:', this.mostrarEstadisticas);
  }

  /**
   * Obtener label para opciones de ordenamiento
   */
  getLabelOrdenamiento(opcion: ProductoSort): string {
    const campoLabels: { [key: string]: string } = {
      'nombre': 'Nombre',
      'precio': 'Precio',
      'categoria': 'Categoría',
      'fechaRegistro': 'Fecha Registro'
    };
    
    const direccionLabel = opcion.direccion === 'asc' ? '↑' : '↓';
    return `${campoLabels[opcion.campo]} ${direccionLabel}`;
  }

  /**
   * Ir a página específica
   */
  irAPagina(pagina: number) {
    if (pagina >= 1 && pagina <= this.totalPaginas && pagina !== this.paginaActual) {
      console.log(`[PRODUCTOS-PAGE] 📄 Navegando a página ${pagina}`);
      this.paginaActual = pagina;
      this.cargarProductos();
    }
  }

  /**
   * Ir a página anterior
   */
  paginaAnterior() {
    if (this.paginaActual > 1) {
      this.irAPagina(this.paginaActual - 1);
    }
  }

  /**
   * Ir a página siguiente
   */
  paginaSiguiente() {
    if (this.paginaActual < this.totalPaginas) {
      this.irAPagina(this.paginaActual + 1);
    }
  }

  /**
   * Obtener rango de páginas para mostrar
   */
  obtenerRangoPaginas(): number[] {
    const paginaActual = this.paginaActual;
    const totalPaginas = this.totalPaginas;
    const rangoMaximo = 5; // Máximo de páginas a mostrar
    
    let inicio = Math.max(1, paginaActual - Math.floor(rangoMaximo / 2));
    let fin = Math.min(totalPaginas, inicio + rangoMaximo - 1);
    
    // Ajustar si estamos cerca del final
    if (fin - inicio + 1 < rangoMaximo) {
      inicio = Math.max(1, fin - rangoMaximo + 1);
    }
    
    const paginas: number[] = [];
    for (let i = inicio; i <= fin; i++) {
      paginas.push(i);
    }
    
    return paginas;
  }

  /**
   * Toggle mostrar/ocultar paginación
   */
  togglePaginacion() {
    this.mostrarPaginacion = !this.mostrarPaginacion;
    console.log('[PRODUCTOS-PAGE] 📄 Paginación visible:', this.mostrarPaginacion);
  }
}