import { Injectable } from '@angular/core';
import { Storage } from '@ionic/storage-angular';
import { 
  ProduccionRegistro, 
  ResumenMensual, 
  EstadisticasCultivo 
} from '../models/produccion.model';

@Injectable({
  providedIn: 'root'
})
export class ProduccionService {
  private registrosKey = 'registros_produccion';
  private initialized = false;

  constructor(private storage: Storage) {
    this.initStorage();
  }

  private async initStorage() {
    try {
      console.log('[PRODUCCION-SERVICE] 📦 Iniciando inicialización de storage...');
      await this.storage.create();
      this.initialized = true;
      console.log('[PRODUCCION-SERVICE] ✅ Storage inicializado correctamente');
    } catch (error) {
      console.error('[PRODUCCION-SERVICE] ❌ Error al inicializar storage:', error);
      this.initialized = false;
      throw error;
    }
  }

  // Validar que el storage esté inicializado
  private async ensureInitialized() {
    if (!this.initialized) {
      await this.initStorage();
    }
  }

  // Crear un nuevo registro
  async crearRegistro(registro: Omit<ProduccionRegistro, 'id' | 'fechaRegistro' | 'precioPorUnidad' | 'ganancia'>): Promise<ProduccionRegistro> {
    await this.ensureInitialized();

    const registroCompleto: ProduccionRegistro = {
      ...registro,
      id: this.generateId(),
      precioPorUnidad: registro.ingresos / registro.cantidad,
      ganancia: registro.ingresos - registro.costoTotal,
      fechaRegistro: new Date().toISOString()
    };

    const registros = await this.getRegistros();
    registros.push(registroCompleto);
    await this.storage.set(this.registrosKey, registros);

    return registroCompleto;
  }

  // Obtener todos los registros
  async getRegistros(): Promise<ProduccionRegistro[]> {
    await this.ensureInitialized();
    const registros = await this.storage.get(this.registrosKey);
    return registros || [];
  }

  // Obtener registros por rango de fechas
  async getRegistrosPorFecha(fechaInicio: string, fechaFin: string): Promise<ProduccionRegistro[]> {
    const registros = await this.getRegistros();
    return registros.filter(r => r.fecha >= fechaInicio && r.fecha <= fechaFin);
  }

  // Obtener registros por tipo de cultivo
  async getRegistrosPorCultivo(tipoCultivo: string): Promise<ProduccionRegistro[]> {
    const registros = await this.getRegistros();
    return registros.filter(r => r.tipoCultivo === tipoCultivo);
  }

  // Eliminar registro
  async eliminarRegistro(id: string): Promise<boolean> {
    await this.ensureInitialized();
    const registros = await this.getRegistros();
    const nuevosRegistros = registros.filter(r => r.id !== id);
    await this.storage.set(this.registrosKey, nuevosRegistros);
    return true;
  }

  // Obtener resumen mensual
  async getResumenMensual(año: number, mes: number): Promise<ResumenMensual> {
    const mesStr = `${año}-${mes.toString().padStart(2, '0')}`;
    const registros = await this.getRegistrosPorFecha(`${mesStr}-01`, `${mesStr}-31`);

    const resumen: ResumenMensual = {
      mes: mesStr,
      totalProduccion: registros.reduce((sum, r) => sum + r.cantidad, 0),
      totalCosto: registros.reduce((sum, r) => sum + r.costoTotal, 0),
      totalIngresos: registros.reduce((sum, r) => sum + r.ingresos, 0),
      totalGanancia: registros.reduce((sum, r) => sum + (r.ingresos - r.costoTotal), 0),
      registros: registros.length
    };

    return resumen;
  }

  // Obtener estadísticas por cultivo
  async getEstadisticasCultivos(): Promise<EstadisticasCultivo[]> {
    const registros = await this.getRegistros();
    const cultivosMap = new Map<string, { produccion: number; ingresos: number }>();

    registros.forEach(r => {
      if (cultivosMap.has(r.tipoCultivo)) {
        const data = cultivosMap.get(r.tipoCultivo)!;
        data.produccion += r.cantidad;
        data.ingresos += r.ingresos;
      } else {
        cultivosMap.set(r.tipoCultivo, { 
          produccion: r.cantidad, 
          ingresos: r.ingresos 
        });
      }
    });

    const totalIngresos = Array.from(cultivosMap.values()).reduce((sum, data) => sum + data.ingresos, 0);

    return Array.from(cultivosMap.entries()).map(([cultivo, data]) => ({
      cultivo,
      totalProduccion: data.produccion,
      totalIngresos: data.ingresos,
      ganancia: data.ingresos - (data.ingresos * 0.6), // Estimación 40% costo
      porcentaje: totalIngresos > 0 ? (data.ingresos / totalIngresos) * 100 : 0
    }));
  }

  // Obtener datos para gráficos de los últimos 6 meses
  async getDatosGraficos(): Promise<{ meses: string[]; producciones: number[]; ingresos: number[] }> {
    const hoy = new Date();
    const meses = [];
    const producciones = [];
    const ingresos = [];

    for (let i = 5; i >= 0; i--) {
      const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
      const año = fecha.getFullYear();
      const mes = fecha.getMonth() + 1;
      
      const resumen = await this.getResumenMensual(año, mes);
      
      meses.push(`${año}-${mes.toString().padStart(2, '0')}`);
      producciones.push(resumen.totalProduccion);
      ingresos.push(resumen.totalIngresos);
    }

    return { meses, producciones, ingresos };
  }

  // Generar datos de ejemplo para demostración
  async generarDatosDemo(): Promise<void> {
    const registrosExistentes = await this.getRegistros();
    if (registrosExistentes.length > 0) return; // No generar si ya hay datos

    const cultivos = ['Café', 'Maíz', 'Frijol', 'Arroz', 'Caña de Azúcar'];
    const productos = [
      'Café Pergamino', 'Café Tostado', 'Maíz Amarillo', 'Maíz Blanco',
      'Frijol Negro', 'Frijol Rojo', 'Arroz Paddy', 'Arroz Blanco',
      'Caña Molida', 'Azúcar Rubia'
    ];
    const unidades = ['kg', 'kg', 'kg', 'kg', 'kg', 'kg', 'kg', 'kg', 'kg', 'kg'];

    const registrosDemo = [];
    const hoy = new Date();

    // Generar registros de los últimos 6 meses
    for (let mes = 5; mes >= 0; mes--) {
      const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - mes, Math.floor(Math.random() * 28) + 1);
      
      // 2-4 registros por mes
      const registrosPorMes = Math.floor(Math.random() * 3) + 2;
      
      for (let i = 0; i < registrosPorMes; i++) {
        const indiceCultivo = Math.floor(Math.random() * cultivos.length);
        const cantidad = Math.floor(Math.random() * 1000) + 100;
        const costoTotal = Math.floor(Math.random() * 500000) + 50000;
        const ingresos = Math.floor(costoTotal * (1.2 + Math.random() * 0.8)); // 20-100% ganancia

        registrosDemo.push({
          fecha: fecha.toISOString().split('T')[0],
          tipoCultivo: cultivos[indiceCultivo],
          producto: productos[indiceCultivo * 2 + Math.floor(Math.random() * 2)],
          cantidad,
          unidad: unidades[indiceCultivo],
          costoTotal,
          ingresos
        });
      }
    }

    for (const registro of registrosDemo) {
      await this.crearRegistro(registro);
    }
  }

  // Utilidad para generar IDs únicos
  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // Limpiar todos los datos
  async limpiarDatos(): Promise<void> {
    await this.ensureInitialized();
    await this.storage.set(this.registrosKey, []);
  }
}