export interface ProduccionRegistro {
  id?: string;
  fecha: string; // YYYY-MM-DD
  tipoCultivo: string; // Café, Maíz, Frijol, etc.
  producto: string; // Tipo específico del producto
  cantidad: number; // Cantidad producida
  unidad: string; // kg, toneladas, cajas, etc.
  costoTotal: number; // Costo total de producción
  ingresos: number; // Ingresos por la venta
  precioPorUnidad?: number; // Calculado automáticamente
  ganancia?: number; // Calculado automáticamente
  fechaRegistro: string; // Timestamp de cuando se registró
}

export interface ResumenMensual {
  mes: string; // YYYY-MM
  totalProduccion: number;
  totalCosto: number;
  totalIngresos: number;
  totalGanancia: number;
  registros: number;
}

export interface EstadisticasCultivo {
  cultivo: string;
  totalProduccion: number;
  totalIngresos: number;
  ganancia: number;
  porcentaje: number;
}

export const TIPOS_CULTIVO = [
  'Café',
  'Maíz',
  'Frijol',
  'Arroz',
  'Caña de Azúcar',
  'Banano',
  'Papa',
  'Yuca',
  'Tomate',
  'Cebolla'
];

export const UNIDADES_MEDIDA = [
  'kg',
  'toneladas',
  'cajas',
  'sacos',
  'libras',
  'litros'
];