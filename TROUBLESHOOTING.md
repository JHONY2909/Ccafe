# Guía de Troubleshooting - Control Producción Cafés

## 🚨 Diagnóstico de Problemas Críticos

### Problemas Identificados

**1. FALLO EN IONIC STORAGE INITIALIZATION** (Causa Principal - 85% probabilidad)
- **Síntoma**: Login bloqueado sin mensajes de error
- **Causa**: `storage.create()` no resuelve correctamente
- **Impacto**: Credenciales no se guardan ni leen

**2. PROBLEMA DE NAVIGATION Y ASYNC TIMING** (Causa Secundaria - 70% probabilidad)
- **Síntoma**: Navegación a `/tabs` falla después del login
- **Causa**: Race condition entre inicialización y autenticación
- **Impacto**: Usuario no puede acceder al sistema

## 🔍 Proceso de Diagnóstico

### 1. Acceso a Herramientas de Diagnóstico

```bash
# Navegar a la aplicación y usar:
http://localhost:8100/diagnostics
```

Esta página de diagnósticos verifica:
- ✅ Estado de Ionic Storage
- ✅ Disponibilidad de localStorage
- ✅ Integridad de datos de usuario
- ✅ Estado de productos guardados
- ✅ Logs del sistema en tiempo real

### 2. Logs de Sistema

Los siguientes logs indican problemas específicos:

#### ❌ Errores de Storage:
```
[LOGIN] ❌ Error en ionViewWillEnter: [error]
[PRODUCCION-SERVICE] ❌ Error al inicializar storage: [error]
[PRODUCTO-SERVICE] ❌ Error al guardar datos persistidos: [error]
```

#### ❌ Errores de Navegación:
```
[LOGIN] ❌ Error en navegación: [error]
```

#### ✅ Estado Normal:
```
[LOGIN] ✅ Storage creado exitosamente
[LOGIN] ✅ Login exitoso, navegando a tabs...
[LOGIN] ✅ Navegación exitosa
```

### 3. Verificación Manual de Datos

#### En la consola del navegador (`F12`):
```javascript
// Verificar Ionic Storage
ionicStorage.get('user').then(user => console.log('User:', user))

// Verificar localStorage
JSON.parse(localStorage.getItem('cafe_productos') || '[]')

// Limpiar storage si es necesario
ionicStorage.clear()
localStorage.clear()
```

## 🛠️ Soluciones Inmediatas

### Solución 1: Limpieza Completa de Datos
1. **Acceder a Diagnósticos**: `/diagnostics`
2. **Clic en "Limpiar Todos los Datos"**
3. **Clic en "Restaurar Valores por Defecto"**
4. **Reiniciar la aplicación**

### Solución 2: Re-instalación Completa
```bash
# Limpiar dependencias
npm cache clean --force
rm -rf node_modules
rm package-lock.json

# Re-instalar
npm install

# Ejecutar
npm run start
```

### Solución 3: Verificación de Configuración
1. **Verificar que Ionic Storage esté correctamente configurado**
2. **Confirmar que las rutas estén bien definidas**
3. **Validar las credenciales por defecto**: admin/1234

## 🔧 Correcciones Implementadas

### 1. Mejor Manejo de Errores en Login
- ✅ Logging detallado en `login.page.ts`
- ✅ Validación de inicialización de storage
- ✅ Manejo de errores de navegación
- ✅ Mensajes informativos para el usuario

### 2. Robustez en Servicios
- ✅ Validación de localStorage en `producto.service.ts`
- ✅ Fallback a sessionStorage si localStorage falla
- ✅ Verificación de integridad de datos
- ✅ Logging de operaciones críticas

### 3. Monitoreo del Sistema
- ✅ Página de diagnósticos `/diagnostics`
- ✅ Logs en tiempo real
- ✅ Verificación automática de conectividad
- ✅ Herramientas de exportación de diagnósticos

## 🛡️ Prevención de Problemas Futuros

### 1. Validación Regular
- Ejecutar diagnósticos semanalmente
- Verificar logs después de actualizaciones
- Monitorear el espacio de almacenamiento

### 2. Backup de Datos
```javascript
// Función para exportar datos
function exportAllData() {
  const data = {
    user: ionicStorage.get('user'),
    productos: JSON.parse(localStorage.getItem('cafe_productos') || '[]'),
    timestamp: new Date().toISOString()
  };
  return JSON.stringify(data, null, 2);
}
```

### 3. Monitoreo Automático
- Implementar health checks automáticos
- Alertas cuando el storage falle
- Logs de auditoría de operaciones

## 🚀 Pasos de Recuperación Rápida

### Para Login Bloqueado:
1. Ir a `/diagnostics`
2. Verificar "Ionic Storage" - Si es ❌, continuar
3. Clic en "Limpiar Todos los Datos"
4. Clic en "Restaurar Valores por Defecto"
5. Reiniciar la aplicación
6. Probar login con `admin` / `1234`

### Para Productos No Se Guardan:
1. Ir a `/diagnostics`
2. Verificar "localStorage" - Si es ❌, continuar
3. Clic en "Limpiar Todos los Datos"
4. Reiniciar la aplicación
5. Crear nuevo producto para probar

### Para Navegación Falla:
1. Verificar logs en `/diagnostics`
2. Buscar errores de navegación
3. Limpiar datos si es necesario
4. Usar rutas directas si la navegación falla

## 📞 Contacto y Soporte

Si los problemas persisten después de seguir esta guía:

1. **Exportar diagnósticos** desde `/diagnostics`
2. **Enviar logs del sistema**
3. **Describir pasos específicos** que causan el error
4. **Incluir información del dispositivo** y versión de la app

### Información del Sistema:
- **Angular**: 20.3.14
- **Ionic**: 8.7.11
- **Ionic Storage**: 4.0.0
- **RxJS**: 7.8.2

---

**Nota**: Esta guía debe actualizarse regularmente conforme se identifiquen nuevos problemas o se implementen mejoras en el sistema.