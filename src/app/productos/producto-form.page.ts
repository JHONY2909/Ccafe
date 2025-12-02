import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AlertController, LoadingController, IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Producto, CATEGORIAS_PRODUCTO } from '../models/producto.model';
import { ProductoService } from '../services/producto.service';

@Component({
  selector: 'app-producto-form',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, IonicModule, RouterModule],
  templateUrl: './producto-form.page.html',
  styleUrls: ['./producto-form.page.scss']
})
export class ProductoFormPage implements OnInit {
  productoForm: FormGroup;
  categorias = CATEGORIAS_PRODUCTO;
  productoId?: string;
  esEdicion = false;
  tituloPagina = 'Nuevo Producto';

  constructor(
    private formBuilder: FormBuilder,
    private productoService: ProductoService,
    private route: ActivatedRoute,
    private router: Router,
    private alertController: AlertController,
    private loadingController: LoadingController
  ) {
    this.productoForm = this.crearFormulario();
  }

  ngOnInit() {
    this.productoId = this.route.snapshot.paramMap.get('id') || undefined;
    this.esEdicion = !!this.productoId;
    
    if (this.esEdicion) {
      this.tituloPagina = 'Editar Producto';
      this.cargarProducto();
    }
  }

  /**
   * Crear formulario reactivo
   */
  private crearFormulario(): FormGroup {
    return this.formBuilder.group({
      nombre: ['', [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(100)
      ]],
      categoria: ['', Validators.required],
      precio: ['', [
        Validators.required,
        Validators.min(0),
        Validators.pattern(/^\d+([.,]\d{1,2})?$/)
      ]]
    });
  }

  /**
   * Cargar producto para edición
   */
  private cargarProducto() {
    if (!this.productoId) return;

    this.productoService.getProducto(this.productoId).subscribe({
      next: (producto) => {
        if (producto) {
          this.productoForm.patchValue({
            nombre: producto.nombre,
            categoria: producto.categoria,
            precio: producto.precio
          });
        } else {
          this.mostrarError('Producto no encontrado');
        }
      },
      error: (error) => {
        this.mostrarError('Error al cargar el producto');
      }
    });
  }

  /**
   * Guardar producto (crear o actualizar)
   */
  async guardar() {
    if (!this.productoForm.valid) {
      this.marcarFormularioComoTouched();
      this.mostrarError('Por favor, completa todos los campos correctamente');
      return;
    }

    const datosFormulario = this.productoForm.value;

    // Verificar si el nombre ya existe
    this.productoService.existeNombre(datosFormulario.nombre, this.productoId).subscribe({
      next: (existe) => {
        if (existe) {
          this.mostrarError('Ya existe un producto con ese nombre');
          return;
        }
        this.ejecutarGuardado(datosFormulario);
      },
      error: (error) => {
        this.mostrarError('Error al verificar el nombre del producto');
      }
    });
  }

  /**
   * Ejecutar guardado después de validaciones
   */
  private async ejecutarGuardado(datosFormulario: any) {
    const loading = await this.loadingController.create({
      message: this.esEdicion ? 'Actualizando producto...' : 'Guardando producto...'
    });
    await loading.present();

    if (this.esEdicion && this.productoId) {
      // Actualizar producto existente
      this.productoService.actualizarProducto(this.productoId, datosFormulario).subscribe({
        next: (producto) => {
          loading.dismiss();
          if (producto) {
            this.mostrarExito('Producto actualizado correctamente');
            this.router.navigate(['/productos']);
          } else {
            this.mostrarError('Error al actualizar el producto');
          }
        },
        error: (error) => {
          loading.dismiss();
          this.mostrarError('Error al actualizar el producto');
        }
      });
    } else {
      // Crear nuevo producto
      this.productoService.crearProducto(datosFormulario).subscribe({
        next: (producto) => {
          loading.dismiss();
          this.mostrarExito('Producto creado correctamente');
          this.router.navigate(['/productos']);
        },
        error: (error) => {
          loading.dismiss();
          this.mostrarError('Error al crear el producto');
        }
      });
    }
  }

  /**
   * Marcar formulario como touched para mostrar errores
   */
  private marcarFormularioComoTouched() {
    Object.keys(this.productoForm.controls).forEach(key => {
      const control = this.productoForm.get(key);
      control?.markAsTouched();
    });
  }

  /**
   * Mostrar mensaje de error
   */
  private async mostrarError(mensaje: string) {
    const alert = await this.alertController.create({
      header: 'Error',
      message: mensaje,
      buttons: ['OK']
    });

    await alert.present();
  }

  /**
   * Mostrar mensaje de éxito
   */
  private async mostrarExito(mensaje: string) {
    const alert = await this.alertController.create({
      header: 'Éxito',
      message: mensaje,
      buttons: ['OK']
    });

    await alert.present();
  }

  /**
   * Cancelar y volver atrás
   */
  async cancelar() {
    if (this.productoForm.dirty) {
      const alert = await this.alertController.create({
        header: 'Confirmar',
        message: '¿Estás seguro de que quieres salir sin guardar los cambios?',
        buttons: [
          {
            text: 'Cancelar',
            role: 'cancel'
          },
          {
            text: 'Salir',
            handler: () => {
              this.router.navigate(['/productos']);
            }
          }
        ]
      });

      await alert.present();
    } else {
      this.router.navigate(['/productos']);
    }
  }

  /**
   * Obtener mensaje de error para un campo específico
   */
  getErrorMessage(fieldName: string): string {
    const control = this.productoForm.get(fieldName);
    
    if (control?.hasError('required')) {
      return 'Este campo es obligatorio';
    }
    
    if (control?.hasError('minlength')) {
      return `Mínimo ${control.errors?.['minlength'].requiredLength} caracteres`;
    }
    
    if (control?.hasError('maxlength')) {
      return `Máximo ${control.errors?.['maxlength'].requiredLength} caracteres`;
    }
    
    if (control?.hasError('min')) {
      return 'El valor debe ser mayor a 0';
    }
    
    if (control?.hasError('pattern')) {
      return 'Ingresa un número válido';
    }
    
    return '';
  }

  /**
   * Verificar si un campo tiene error
   */
  tieneError(fieldName: string): boolean {
    const control = this.productoForm.get(fieldName);
    return !!(control?.invalid && control?.touched);
  }
}