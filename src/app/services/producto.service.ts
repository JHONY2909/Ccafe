import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { delay, map } from 'rxjs/operators';
import { Producto, ProductoFilter, ProductoSort, OPCIONES_ORDENAMIENTO, CATEGORIAS_PRODUCTO } from '../models/producto.model';

@Injectable({
  providedIn: 'root'
})
export class ProductoService {
  private productosSubject = new BehaviorSubject<Producto[]>([]);
  public productos$ = this.productosSubject.asObservable();

  // Configuración de paginación
  private TAMANO_PAGINA = 10;
  private paginaActual = 1;

  // Datos de ejemplo para desarrollo
  private productosEjemplo: Producto[] = [
    { id: '1', nombre: 'Café Americano', categoria: 'Bebidas', precio: 3500, activo: true },
    { id: '2', nombre: 'Café Cappuccino', categoria: 'Bebidas', precio: 4500, activo: true },
    { id: '3', nombre: 'Sandwich Club', categoria: 'Comida', precio: 12000, activo: true },
    { id: '4', nombre: 'Cheesecake', categoria: 'Postres', precio: 8500, activo: true },
    { id: '5', nombre: 'Empanadas', categoria: 'Snacks', precio: 2500, activo: true },
    { id: '6', nombre: 'Té Verde', categoria: 'Bebidas', precio: 3000, activo: true }
  ];

  constructor() {
    console.log('[PRODUCTO-SERVICE] 🚀 Inicializando servicio de productos...');
    console.log('[PRODUCTO-SERVICE] 📋 Datos de ejemplo cargados:', this.productosEjemplo.length, 'productos');
    
    // Cargar datos persistidos o usar datos iniciales
    this.cargarDatosPersistidos();
  }

  /**
   * Cargar datos persistidos desde localStorage
   */
  private cargarDatosPersistidos() {
    try {
      const datosGuardados = localStorage.getItem('cafe_productos');
      if (datosGuardados) {
        const productosParseados = JSON.parse(datosGuardados);
        console.log('[PRODUCTO-SERVICE] 💾 Datos persistidos cargados:', productosParseados.length, 'productos');
        this.productosSubject.next(productosParseados);
      } else {
        console.log('[PRODUCTO-SERVICE] 🔄 No hay datos persistidos, usando datos de ejemplo');
        this.productosSubject.next(this.productosEjemplo);
      }
    } catch (error) {
      console.error('[PRODUCTO-SERVICE] ❌ Error al cargar datos persistidos:', error);
      this.productosSubject.next(this.productosEjemplo);
    }
  }

  /**
   * Guardar datos en localStorage con retry y backoff exponencial
   */
  private async guardarDatosPersistidos(productos: Producto[], maxRetries: number = 3): Promise<void> {
    let lastError: any;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`[PRODUCTO-SERVICE] 💾 Intento ${attempt}/${maxRetries} de guardar datos...`);
        
        // Validar datos antes de guardar
        if (!productos || !Array.isArray(productos)) {
          throw new Error('Datos de productos inválidos para guardar');
        }
        
        // Verificar localStorage disponibilidad
        if (typeof localStorage === 'undefined') {
          throw new Error('localStorage no está disponible');
        }
        
        // Verificar cuota disponible
        if ('storage' in navigator && 'estimate' in navigator.storage) {
          const estimate = await navigator.storage.estimate();
          const quota = estimate.quota || 0;
          const usage = estimate.usage || 0;
          const available = quota - usage;
          const dataSize = new Blob([JSON.stringify(productos)]).size;
          
          if (dataSize > available * 0.9) { // Usar máximo 90% del espacio disponible
            throw new Error(`Espacio insuficiente. Disponible: ${Math.round(available/1024/1024)}MB, Requerido: ${Math.round(dataSize/1024/1024)}MB`);
          }
        }
        
        const datosJson = JSON.stringify(productos);
        localStorage.setItem('cafe_productos', datosJson);
        
        // Verificar que se guardó correctamente
        const verificacion = localStorage.getItem('cafe_productos');
        if (!verificacion) {
          throw new Error('Fallo en verificación de guardado');
        }
        
        // Verificar integridad de datos
        try {
          const parsed = JSON.parse(verificacion);
          if (parsed.length !== productos.length) {
            throw new Error('Corrupción de datos detectada durante guardado');
          }
        } catch (parseError) {
          throw new Error('Los datos guardados están corruptos');
        }
        
        console.log(`[PRODUCTO-SERVICE] ✅ Datos guardados exitosamente en intento ${attempt}:`, productos.length, 'productos');
        return;
        
      } catch (error) {
        lastError = error;
        console.error(`[PRODUCTO-SERVICE] ❌ Error en intento ${attempt}:`, error);
        
        // Verificar si es un error crítico
        if (this.isCriticalStorageError(error)) {
          console.error('[PRODUCTO-SERVICE] 💥 Error crítico de storage, no se reintentará');
          break;
        }
        
        if (attempt < maxRetries) {
          const backoffTime = Math.pow(2, attempt - 1) * 1000; // Backoff exponencial
          console.log(`[PRODUCTO-SERVICE] ⏳ Esperando ${backoffTime}ms antes del siguiente intento...`);
          await this.delay(backoffTime);
        }
      }
    }
    
    // Todos los intentos fallaron, intentar fallback
    console.log('[PRODUCTO-SERVICE] 🔄 Intentando fallback a sessionStorage...');
    try {
      sessionStorage.setItem('cafe_productos_fallback', JSON.stringify(productos));
      console.log('[PRODUCTO-SERVICE] ✅ Fallback guardado en sessionStorage');
      alert('Advertencia: Los datos se guardaron temporalmente. Se recomienda limpiar espacio de almacenamiento.');
    } catch (fallbackError) {
      console.error('[PRODUCTO-SERVICE] ❌ Fallback también falló:', fallbackError);
      throw new Error(`Error crítico: No se pudieron guardar los datos después de ${maxRetries} intentos. ${lastError?.message || lastError}`);
    }
  }

  private isCriticalStorageError(error: any): boolean {
    const criticalErrors = [
      'QuotaExceededError',
      'InvalidStateError', 
      'SecurityError',
      'DataError',
      'SyntaxError'
    ];
    
    const errorName = error?.name || '';
    const errorMessage = error?.message?.toLowerCase() || '';
    
    return criticalErrors.some(critical => 
      errorName.includes(critical) || errorMessage.includes(critical.toLowerCase())
    ) || errorName === 'NS_ERROR_FILE_CORRUPTED';
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Obtener todos los productos
   */
  getProductos(): Observable<Producto[]> {
    return this.productos$;
  }

  /**
   * Obtener producto por ID
   */
  getProducto(id: string): Observable<Producto | undefined> {
    return this.productos$.pipe(
      map(productos => productos.find(p => p.id === id))
    );
  }

  /**
   * Crear nuevo producto
   */
  async crearProducto(producto: Omit<Producto, 'id'>): Promise<Producto> {
    console.log('[PRODUCTO-SERVICE] ➕ Creando producto:', producto);
    
    const nuevoProducto: Producto = {
      ...producto,
      id: this.generarId(),
      fechaRegistro: new Date().toISOString(),
      activo: true
    };

    const productosActuales = this.productosSubject.value;
    const productosActualizados = [...productosActuales, nuevoProducto];
    
    // Guardar cambios persistentemente
    await this.guardarDatosPersistidos(productosActualizados);
    this.productosSubject.next(productosActualizados);

    console.log('[PRODUCTO-SERVICE] ✅ Producto creado exitosamente:', nuevoProducto);
    
    // Simular delay de red
    await this.delay(500);
    return nuevoProducto;
  }

  /**
   * Actualizar producto existente
   */
  async actualizarProducto(id: string, producto: Partial<Producto>): Promise<Producto | null> {
    console.log('[PRODUCTO-SERVICE] 🔄 Actualizando producto:', { id, cambios: producto });
    
    const productosActuales = this.productosSubject.value;
    const indice = productosActuales.findIndex(p => p.id === id);

    if (indice === -1) {
      console.log('[PRODUCTO-SERVICE] ❌ Producto no encontrado para actualizar:', id);
      return null;
    }

    const productoActualizado: Producto = {
      ...productosActuales[indice],
      ...producto
    };

    const productosActualizados = [...productosActuales];
    productosActualizados[indice] = productoActualizado;
    
    // Guardar cambios persistentemente
    await this.guardarDatosPersistidos(productosActualizados);
    this.productosSubject.next(productosActualizados);

    console.log('[PRODUCTO-SERVICE] ✅ Producto actualizado exitosamente:', productoActualizado);
    
    // Simular delay de red
    await this.delay(500);
    return productoActualizado;
  }

  /**
   * Eliminar producto
   */
  async eliminarProducto(id: string): Promise<boolean> {
    console.log('[PRODUCTO-SERVICE] 🗑️ Eliminando producto:', id);
    
    const productosActuales = this.productosSubject.value;
    const producto = productosActuales.find(p => p.id === id);
    const productosActualizados = productosActuales.filter(p => p.id !== id);
    
    if (productosActualizados.length === productosActuales.length) {
      console.log('[PRODUCTO-SERVICE] ❌ Producto no encontrado para eliminar:', id);
      return false; // No se encontró el producto
    }

    // Guardar cambios persistentemente
    await this.guardarDatosPersistidos(productosActualizados);
    this.productosSubject.next(productosActualizados);

    console.log('[PRODUCTO-SERVICE] ✅ Producto eliminado exitosamente:', producto?.nombre);
    
    // Simular delay de red
    await this.delay(500);
    return true;
  }

  /**
   * Buscar productos por texto
   */
  buscarProductos(texto: string): Observable<Producto[]> {
    console.log('[PRODUCTO-SERVICE] 🔍 Buscando productos con texto:', texto);
    
    if (!texto?.trim()) {
      console.log('[PRODUCTO-SERVICE] 📋 Texto vacío, devolviendo todos los productos');
      return this.getProductos();
    }

    const textoLower = texto.toLowerCase().trim();
    return this.productos$.pipe(
      map(productos => {
        const resultados = productos.filter(producto =>
          producto.nombre.toLowerCase().includes(textoLower) ||
          producto.categoria.toLowerCase().includes(textoLower)
        );
        console.log(`[PRODUCTO-SERVICE] 🔍 Búsqueda "${texto}" encontrada ${resultados.length} resultados`);
        return resultados;
      })
    );
  }

  /**
   * Filtrar productos por categoría
   */
  filtrarPorCategoria(categoria: string): Observable<Producto[]> {
    console.log('[PRODUCTO-SERVICE] 🏷️ Filtrando productos por categoría:', categoria);
    
    if (!categoria || categoria === 'Todas') {
      console.log('[PRODUCTO-SERVICE] 📋 Categoría "Todas", devolviendo todos los productos');
      return this.getProductos();
    }

    return this.productos$.pipe(
      map(productos => {
        const resultados = productos.filter(producto => producto.categoria === categoria);
        console.log(`[PRODUCTO-SERVICE] 🏷️ Categoría "${categoria}" encontrada ${resultados.length} resultados`);
        return resultados;
      })
    );
  }

  /**
   * Buscar y filtrar productos
   */
  filtrarProductos(filtro: ProductoFilter): Observable<Producto[]> {
    console.log('[PRODUCTO-SERVICE] 🔧 Aplicando filtros:', filtro);
    
    return this.productos$.pipe(
      map(productos => {
        let productosFiltrados = [...productos];
        console.log(`[PRODUCTO-SERVICE] 📋 Iniciando con ${productosFiltrados.length} productos`);

        // Filtrar por texto
        if (filtro.searchText?.trim()) {
          const textoLower = filtro.searchText.toLowerCase().trim();
          const antesFiltroTexto = productosFiltrados.length;
          productosFiltrados = productosFiltrados.filter(producto =>
            producto.nombre.toLowerCase().includes(textoLower) ||
            producto.categoria.toLowerCase().includes(textoLower)
          );
          console.log(`[PRODUCTO-SERVICE] 🔍 Filtro de texto "${textoLower}": ${antesFiltroTexto} -> ${productosFiltrados.length}`);
        }

        // Filtrar por categoría
        if (filtro.categoria && filtro.categoria !== 'Todas') {
          const antesFiltroCategoria = productosFiltrados.length;
          productosFiltrados = productosFiltrados.filter(
            producto => producto.categoria === filtro.categoria
          );
          console.log(`[PRODUCTO-SERVICE] 🏷️ Filtro de categoría "${filtro.categoria}": ${antesFiltroCategoria} -> ${productosFiltrados.length}`);
        }

        // Filtrar solo productos activos
        const antesFiltroActivos = productosFiltrados.length;
        productosFiltrados = productosFiltrados.filter(producto => producto.activo !== false);
        console.log(`[PRODUCTO-SERVICE] 📊 Filtro activos: ${antesFiltroActivos} -> ${productosFiltrados.length}`);

        console.log(`[PRODUCTO-SERVICE] ✅ Filtros aplicados. Resultados finales: ${productosFiltrados.length}`);
        return productosFiltrados;
      })
    );
  }

  /**
   * Obtener categorías disponibles
   */
  getCategorias(): string[] {
    return [...CATEGORIAS_PRODUCTO];
  }

  /**
   * Generar ID único
   */
  private generarId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  /**
   * Verificar si el nombre del producto ya existe
   */
  existeNombre(nombre: string, excludeId?: string): Observable<boolean> {
    const nombreLower = nombre.toLowerCase().trim();
    return this.productos$.pipe(
      map(productos => productos.some(producto =>
        producto.nombre.toLowerCase() === nombreLower &&
        producto.id !== excludeId
      ))
    );
  }

  /**
   * Cambiar estado activo/inactivo del producto
   */
  async cambiarEstado(id: string, activo: boolean): Promise<Producto | null> {
    return this.actualizarProducto(id, { activo });
  }

  /**
   * Ordenar productos por criterio
   */
  ordenarProductos(productos: Producto[], sort: ProductoSort): Producto[] {
    console.log('[PRODUCTO-SERVICE] 🔄 Ordenando productos por:', sort);
    
    const productosOrdenados = [...productos].sort((a, b) => {
      let valorA: any, valorB: any;
      
      // Obtener valores según el campo de ordenamiento
      switch (sort.campo) {
        case 'nombre':
          valorA = a.nombre?.toLowerCase() || '';
          valorB = b.nombre?.toLowerCase() || '';
          break;
        case 'precio':
          valorA = a.precio || 0;
          valorB = b.precio || 0;
          break;
        case 'categoria':
          valorA = a.categoria?.toLowerCase() || '';
          valorB = b.categoria?.toLowerCase() || '';
          break;
        case 'fechaRegistro':
          valorA = new Date(a.fechaRegistro || 0).getTime();
          valorB = new Date(b.fechaRegistro || 0).getTime();
          break;
        default:
          return 0;
      }

      // Aplicar dirección de ordenamiento
      let resultado = 0;
      if (valorA < valorB) {
        resultado = -1;
      } else if (valorA > valorB) {
        resultado = 1;
      }

      return sort.direccion === 'desc' ? -resultado : resultado;
    });

    console.log(`[PRODUCTO-SERVICE] ✅ Productos ordenados exitosamente (${sort.campo} ${sort.direccion})`);
    return productosOrdenados;
  }

  /**
   * Obtener opciones de ordenamiento disponibles
   */
  getOpcionesOrdenamiento(): ProductoSort[] {
    return [...OPCIONES_ORDENAMIENTO];
  }

  /**
   * Filtrar y ordenar productos (combinado)
   */
  filtrarYOOrdenar(filtro: ProductoFilter, sort: ProductoSort): Observable<Producto[]> {
    return this.filtrarProductos(filtro).pipe(
      map(productos => {
        console.log('[PRODUCTO-SERVICE] 🔧 Aplicando ordenamiento después del filtrado');
        return this.ordenarProductos(productos, sort);
      })
    );
  }

  /**
   * Obtener estadísticas de productos
   */
  obtenerEstadisticas(): Observable<any> {
    return this.productos$.pipe(
      map(productos => {
        const stats = {
          total: productos.length,
          porCategoria: {} as { [key: string]: number },
          precioPromedio: 0,
          precioMinimo: 0,
          precioMaximo: 0,
          productosActivos: productos.filter(p => p.activo !== false).length,
          productosInactivos: productos.filter(p => p.activo === false).length
        };

        // Calcular estadísticas por categoría
        productos.forEach(producto => {
          const categoria = producto.categoria || 'Sin categoría';
          stats.porCategoria[categoria] = (stats.porCategoria[categoria] || 0) + 1;
        });

        // Calcular estadísticas de precio
        if (productos.length > 0) {
          const precios = productos.map(p => p.precio || 0);
          stats.precioMinimo = Math.min(...precios);
          stats.precioMaximo = Math.max(...precios);
          stats.precioPromedio = precios.reduce((sum, precio) => sum + precio, 0) / precios.length;
        }

        console.log('[PRODUCTO-SERVICE] 📊 Estadísticas calculadas:', stats);
        return stats;
      })
    );
  }

  /**
   * Exportar productos a JSON
   */
  exportarProductos(): string {
    const productos = this.productosSubject.value;
    const datosExportacion = {
      fechaExportacion: new Date().toISOString(),
      totalProductos: productos.length,
      productos: productos
    };
    
    console.log('[PRODUCTO-SERVICE] 📤 Exportando productos:', productos.length);
    return JSON.stringify(datosExportacion, null, 2);
  }

  /**
   * Importar productos desde JSON
   */
  async importarProductos(jsonData: string): Promise<boolean> {
    console.log('[PRODUCTO-SERVICE] 📥 Importando productos desde JSON');
    
    try {
      const datosImportacion = JSON.parse(jsonData);
      let productosImportados: Producto[] = [];

      // Determinar estructura de los datos importados
      if (datosImportacion.productos && Array.isArray(datosImportacion.productos)) {
        productosImportados = datosImportacion.productos;
      } else if (Array.isArray(datosImportacion)) {
        productosImportados = datosImportacion;
      } else {
        console.log('[PRODUCTO-SERVICE] ❌ Formato de datos no reconocido');
        return false;
      }

      // Validar productos importados
      const productosValidos = productosImportados.filter(p => p.nombre && p.categoria && typeof p.precio === 'number');
      
      if (productosValidos.length !== productosImportados.length) {
        console.log(`[PRODUCTO-SERVICE] ⚠️ ${productosImportados.length - productosValidos.length} productos fueron ignorados por validación`);
      }

      if (productosValidos.length === 0) {
        console.log('[PRODUCTO-SERVICE] ❌ No hay productos válidos para importar');
        return false;
      }

      // Reemplazar datos actuales con los importados
      await this.guardarDatosPersistidos(productosValidos);
      this.productosSubject.next(productosValidos);

      console.log(`[PRODUCTO-SERVICE] ✅ ${productosValidos.length} productos importados exitosamente`);
      return true;

    } catch (error) {
      console.error('[PRODUCTO-SERVICE] ❌ Error al importar productos:', error);
      return false;
    }
  }

  /**
   * Obtener productos paginados
   */
  obtenerProductosPaginados(pagina: number = 1, tamanoPagina: number = this.TAMANO_PAGINA): Observable<{productos: Producto[], total: number, pagina: number, totalPaginas: number}> {
    console.log(`[PRODUCTO-SERVICE] 📄 Obteniendo productos paginados: página ${pagina}, tamaño ${tamanoPagina}`);
    
    return this.productos$.pipe(
      map(productos => {
        const total = productos.length;
        const totalPaginas = Math.ceil(total / tamanoPagina);
        const inicio = (pagina - 1) * tamanoPagina;
        const fin = inicio + tamanoPagina;
        const productosPaginados = productos.slice(inicio, fin);

        console.log(`[PRODUCTO-SERVICE] 📄 Paginación: ${inicio}-${fin} de ${total}, página ${pagina}/${totalPaginas}`);
        
        return {
          productos: productosPaginados,
          total,
          pagina,
          totalPaginas
        };
      })
    );
  }

  /**
   * Obtener productos filtrados y paginados
   */
  obtenerProductosFiltradosYPaginados(filtro: ProductoFilter, pagina: number = 1, tamanoPagina: number = this.TAMANO_PAGINA): Observable<{productos: Producto[], total: number, pagina: number, totalPaginas: number}> {
    console.log(`[PRODUCTO-SERVICE] 🔄 Obteniendo productos filtrados y paginados: página ${pagina}`);
    
    return this.filtrarProductos(filtro).pipe(
      map(productos => {
        const total = productos.length;
        const totalPaginas = Math.ceil(total / tamanoPagina);
        const inicio = (pagina - 1) * tamanoPagina;
        const fin = inicio + tamanoPagina;
        const productosPaginados = productos.slice(inicio, fin);

        console.log(`[PRODUCTO-SERVICE] 🔄 Filtrados y paginados: ${inicio}-${fin} de ${total}, página ${pagina}/${totalPaginas}`);
        
        return {
          productos: productosPaginados,
          total,
          pagina,
          totalPaginas
        };
      })
    );
  }

  /**
   * Obtener productos filtrados, ordenados y paginados
   */
  obtenerProductosFiltradosOrdenadosYPaginados(filtro: ProductoFilter, sort: ProductoSort, pagina: number = 1, tamanoPagina: number = this.TAMANO_PAGINA): Observable<{productos: Producto[], total: number, pagina: number, totalPaginas: number}> {
    console.log(`[PRODUCTO-SERVICE] 🔄🔄 Obteniendo productos completos con paginación: página ${pagina}`);
    
    return this.filtrarYOOrdenar(filtro, sort).pipe(
      map(productos => {
        const total = productos.length;
        const totalPaginas = Math.ceil(total / tamanoPagina);
        const inicio = (pagina - 1) * tamanoPagina;
        const fin = inicio + tamanoPagina;
        const productosPaginados = productos.slice(inicio, fin);

        console.log(`[PRODUCTO-SERVICE] 🔄🔄 Completos y paginados: ${inicio}-${fin} de ${total}, página ${pagina}/${totalPaginas}`);
        
        return {
          productos: productosPaginados,
          total,
          pagina,
          totalPaginas
        };
      })
    );
  }

  /**
   * Cambiar tamaño de página
   */
  cambiarTamanoPagina(tamano: number): void {
    this.TAMANO_PAGINA = tamano;
    this.paginaActual = 1; // Reset a primera página
    console.log(`[PRODUCTO-SERVICE] 📏 Tamaño de página cambiado a: ${tamano}`);
  }

  /**
   * Obtener configuración de paginación actual
   */
  getConfiguracionPaginacion() {
    return {
      tamanoPagina: this.TAMANO_PAGINA,
      paginaActual: this.paginaActual
    };
  }
}