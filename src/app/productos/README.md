# Módulo de Producto - CRUD Completo

Este módulo contiene toda la funcionalidad CRUD (Crear, Leer, Actualizar, Eliminar) para la entidad Producto en Ionic + Angular.

## Archivos Generados

### Modelos
- `src/app/models/producto.model.ts` - Interface y constantes del producto

### Servicios
- `src/app/services/producto.service.ts` - Servicio con todas las operaciones CRUD

### Páginas y Componentes
- `src/app/productos/productos.page.ts` - Página de lista con búsqueda y filtros
- `src/app/productos/productos.page.html` - Template HTML de la lista
- `src/app/productos/productos.page.scss` - Estilos CSS de la lista
- `src/app/productos/producto-form.page.ts` - Página de formulario para crear/editar
- `src/app/productos/producto-form.page.html` - Template HTML del formulario
- `src/app/productos/producto-form.page.scss` - Estilos CSS del formulario

### Módulos y Rutas
- `src/app/productos/productos.module.ts` - Módulo principal del producto
- `src/app/productos/productos-routing.module.ts` - Configuración de rutas

## Funcionalidades Incluidas

✅ **CRUD Completo**
- Listar productos
- Crear nuevo producto
- Editar producto existente
- Eliminar producto con confirmación

✅ **Búsqueda y Filtros**
- Búsqueda por texto (nombre o categoría)
- Filtro por categoría
- Combinación de búsqueda y filtros
- Limpiar filtros

✅ **Interfaz de Usuario**
- Diseño responsive con Ionic
- Pull-to-refresh
- Floating action button
- Sliding items para acciones
- Validación de formularios
- Manejo de errores y mensajes

✅ **Validaciones**
- Validación de campos requeridos
- Validación de longitud mínima/máxima
- Validación de formato de precio
- Verificación de nombres duplicados

## Cómo Integrar

### 1. Importar el Módulo
En `src/app/app.module.ts`, agrega:
```typescript
import { ProductosModule } from './productos/productos.module';

@NgModule({
  imports: [
    // ... otros imports
    ProductosModule,
    // ... resto de imports
  ],
})
```

### 2. Agregar Rutas Principales
En `src/app/app-routing.module.ts`, agrega:
```typescript
import { ProductosModule } from './productos/productos.module';

const routes: Routes = [
  // ... otras rutas
  {
    path: 'productos',
    loadChildren: () => import('./productos/productos.module').then(m => m.ProductosModule)
  }
];
```

### 3. Navegación
Para navegar al módulo de productos desde cualquier parte de tu aplicación:

```typescript
import { Router } from '@angular/router';

// Navegar a la lista de productos
this.router.navigate(['/productos/lista']);

// Navegar a formulario para nuevo producto
this.router.navigate(['/productos/form']);

// Navegar a formulario para editar producto
this.router.navigate(['/productos/form', productoId]);
```

## Personalización

### Agregar Más Categorías
Edita `CATEGORIAS_PRODUCTO` en `producto.model.ts`:
```typescript
export const CATEGORIAS_PRODUCTO = [
  'Bebidas',
  'Comida', 
  'Postres',
  'Snacks',
  'Bocadillos',
  'Otros',
  'Tu Nueva Categoría' // Agregar aquí
];
```

### Modificar Validaciones
Edita las validaciones en `producto-form.page.ts` en el método `crearFormulario()`.

### Cambiar Estilos
Modifica los archivos `.scss` para personalizar la apariencia.

## Notas Importantes

- **Datos de Ejemplo**: El servicio incluye datos de ejemplo para desarrollo
- **Almacenamiento**: Actualmente usa BehaviorSubject, puedes cambiarlo por una base de datos real
- **Validaciones**: Todas las validaciones están del lado del cliente
- **Responsive**: Diseñado para funcionar en móviles y desktop
- **Dark Mode**: Compatible con modo oscuro de Ionic

## Próximos Pasos

Para producción, considera:
1. Conectar con una API real
2. Implementar autenticación/autorización
3. Agregar imágenes para productos
4. Implementar paginación para listas grandes
5. Agregar pruebas unitarias
6. Implementar estado offline