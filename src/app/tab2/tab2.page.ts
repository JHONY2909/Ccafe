import { Component } from '@angular/core';
import { IonicModule, ToastController } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ProduccionService } from '../services/produccion.service';
import { TIPOS_CULTIVO, UNIDADES_MEDIDA } from '../models/produccion.model';

@Component({
  selector: 'app-tab2',
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss']
})
export class Tab2Page {
  registroForm: FormGroup;
  tiposCultivo = TIPOS_CULTIVO;
  unidadesMedida = UNIDADES_MEDIDA;
  productos: string[] = [];
  cargando = false;
  
  // Referencia global para usar en templates
  Math = Math;

  constructor(
    private formBuilder: FormBuilder,
    private produccionService: ProduccionService,
    private toastController: ToastController,
    private router: Router
  ) {
    this.registroForm = this.createForm();
  }

  private createForm(): FormGroup {
    return this.formBuilder.group({
      fecha: [new Date().toISOString().split('T')[0], [Validators.required]],
      tipoCultivo: ['', [Validators.required]],
      producto: ['', [Validators.required]],
      cantidad: ['', [Validators.required, Validators.min(0.1)]],
      unidad: ['', [Validators.required]],
      costoTotal: ['', [Validators.required, Validators.min(0)]],
      ingresos: ['', [Validators.required, Validators.min(0)]]
    });
  }

  onTipoCultivoChange() {
    const tipoCultivo = this.registroForm.get('tipoCultivo')?.value;
    this.actualizarProductos(tipoCultivo);
    // Limpiar producto al cambiar cultivo
    this.registroForm.get('producto')?.setValue('');
  }

  private actualizarProductos(tipoCultivo: string) {
    switch (tipoCultivo) {
      case 'Café':
        this.productos = ['Café Pergamino', 'Café Tostado', 'Café Molido', 'Café Grano'];
        break;
      case 'Maíz':
        this.productos = ['Maíz Amarillo', 'Maíz Blanco', 'Maíz Dulce'];
        break;
      case 'Frijol':
        this.productos = ['Frijol Negro', 'Frijol Rojo', 'Frijol Cargamanto', 'Frijol Calima'];
        break;
      case 'Arroz':
        this.productos = ['Arroz Paddy', 'Arroz Blanco', 'Arroz Integral'];
        break;
      case 'Caña de Azúcar':
        this.productos = ['Caña Molida', 'Azúcar Rubia', 'Azúcar Blanca', 'Melaza'];
        break;
      case 'Banano':
        this.productos = ['Banano Caja', 'Banano Criollo', 'Banano Plátano'];
        break;
      case 'Papa':
        this.productos = ['Papa Criolla', 'Papa Parda', 'Papa Rubí', 'Papa Sabanera'];
        break;
      case 'Yuca':
        this.productos = ['Yuca Brava', 'Yuca Dulce', 'Yuca Amarga'];
        break;
      case 'Tomate':
        this.productos = ['Tomate Chonto', 'Tomate Cherry', 'Tomate Riñón'];
        break;
      case 'Cebolla':
        this.productos = ['Cebolla Cabezona', 'Cebolla Larga', 'Cebolla Morada'];
        break;
      default:
        this.productos = [];
    }
  }

  calcularPrecioUnitario(): number {
    const cantidad = this.registroForm.get('cantidad')?.value || 0;
    const ingresos = this.registroForm.get('ingresos')?.value || 0;
    return cantidad > 0 ? ingresos / cantidad : 0;
  }

  calcularGanancia(): number {
    const costoTotal = this.registroForm.get('costoTotal')?.value || 0;
    const ingresos = this.registroForm.get('ingresos')?.value || 0;
    return ingresos - costoTotal;
  }

  async guardarRegistro() {
    if (this.registroForm.invalid) {
      this.mostrarMensaje('Por favor, completa todos los campos requeridos', 'warning');
      return;
    }

    this.cargando = true;

    try {
      const datosFormulario = this.registroForm.value;
      
      await this.produccionService.crearRegistro({
        fecha: datosFormulario.fecha,
        tipoCultivo: datosFormulario.tipoCultivo,
        producto: datosFormulario.producto,
        cantidad: parseFloat(datosFormulario.cantidad),
        unidad: datosFormulario.unidad,
        costoTotal: parseFloat(datosFormulario.costoTotal),
        ingresos: parseFloat(datosFormulario.ingresos)
      });

      this.mostrarMensaje('Registro guardado exitosamente', 'success');
      this.limpiarFormulario();

    } catch (error) {
      console.error('Error guardando registro:', error);
      this.mostrarMensaje('Error al guardar el registro', 'danger');
    } finally {
      this.cargando = false;
    }
  }

  limpiarFormulario() {
    this.registroForm.reset();
    this.registroForm.patchValue({
      fecha: new Date().toISOString().split('T')[0]
    });
    this.productos = [];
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

  // Validaciones para mostrar errores en tiempo real
  getErrorMessage(fieldName: string): string {
    const field = this.registroForm.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) return 'Este campo es requerido';
      if (field.errors['min']) return 'El valor debe ser mayor a 0';
      return 'Valor inválido';
    }
    return '';
  }

  validarCampo(fieldName: string): boolean {
    const field = this.registroForm.get(fieldName);
    return !!(field?.invalid && field?.touched);
  }

  formatearMoneda(valor: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0
    }).format(valor);
  }

  irAlResumen() {
    this.router.navigate(['/tabs/tab1']);
  }
}