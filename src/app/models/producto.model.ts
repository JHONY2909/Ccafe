export interface Producto {
  id?: string;
  nombre: string;
  categoria: string;
  precio: number;
  fechaRegistro?: string;
  activo?: boolean;
}

export interface ProductoFilter {
  searchText?: string;
  categoria?: string;
}

export interface ProductoSort {
  campo: 'nombre' | 'precio' | 'categoria' | 'fechaRegistro';
  direccion: 'asc' | 'desc';
}

export const OPCIONES_ORDENAMIENTO: ProductoSort[] = [
  { campo: 'nombre', direccion: 'asc' },
  { campo: 'precio', direccion: 'asc' },
  { campo: 'precio', direccion: 'desc' },
  { campo: 'categoria', direccion: 'asc' },
  { campo: 'fechaRegistro', direccion: 'desc' },
  { campo: 'fechaRegistro', direccion: 'asc' }
];

export const CATEGORIAS_PRODUCTO = [
  'Bebidas',
  'Comida',
  'Postres',
  'Snacks',
  'Bocadillos',
  'Otros'
];