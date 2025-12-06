// --- CONFIGURACIÓN GLOBAL ---
// Reemplaza ESTA_URL_DE_TU_SCRIPT con la URL de despliegue de tu Google Apps Script
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwe4kNxadATUXBFO8xxyRt3MAOUVdp_7LKSwGZ1HLWvS1hNufpSXdqtVLYk6I0YMGtW/exec'; 
let productosData = []; // Almacenará el JSON de productos
let productoSeleccionado = null; // Guardará el objeto del producto actual
let cantidadSeleccionada = 1; // Cantidad inicial

// --- ELEMENTOS DEL DOM ---
const form = document.getElementById('registroVentaForm');
const productoInput = document.getElementById('productoInput');
const productosList = document.getElementById('productosList');
const cantidadSelector = document.getElementById('cantidadSelector');
const cantidadManual = document.getElementById('cantidadManual');
const colorInput = document.getElementById('colorInput');
const estadoMensaje = document.getElementById('estadoMensaje');
const confirmacionProducto = document.getElementById('confirmacionProducto');

// 1. Carga los datos de productos desde el JSON local
async function cargarProductos() {
    try {
        const response = await fetch('data/productos.json');
        productosData = await response.json();
        console.log(`Productos cargados: ${productosData.length}`);
    } catch (error) {
        console.error('Error al cargar productos.json:', error);
        alert('Error crítico: No se pudieron cargar las referencias de productos.');
    }
}

// 2. Maneja el Autocompletar y la Selección del Producto
productoInput.addEventListener('input', (e) => {
    const busqueda = e.target.value.toLowerCase();
    
    // Filtra los productos que coinciden con el nombre
    const sugerencias = productosData.filter(p => p.nombre.toLowerCase().includes(busqueda));

    // Limpia la lista de sugerencias y el producto seleccionado
    productosList.innerHTML = '';
    productoSeleccionado = null;
    confirmacionProducto.textContent = '';

    // Rellena el datalist con las sugerencias (máximo 10)
    sugerencias.slice(0, 10).forEach(p => {
        const option = document.createElement('option');
        option.value = p.nombre;
        productosList.appendChild(option);
    });

    // Intenta encontrar la coincidencia exacta después de la búsqueda (la selección del usuario)
    const coincidencia = productosData.find(p => p.nombre === e.target.value);
    
    if (coincidencia) {
        productoSeleccionado = coincidencia;
        confirmacionProducto.textContent = `Seleccionado: ${productoSeleccionado.nombre}`;
        // Opcional: enfocar el siguiente campo para mayor velocidad
        cantidadManual.focus(); 
    }
});

// 3. Maneja la selección de Cantidad con los botones
cantidadSelector.addEventListener('click', (e) => {
    if (e.target.classList.contains('btn-cantidad')) {
        // Desactiva todos los botones y activa el presionado
        document.querySelectorAll('.btn-cantidad').forEach(btn => btn.classList.remove('activo'));
        e.target.classList.add('activo');

        // Asigna la cantidad del botón
        cantidadSeleccionada = parseInt(e.target.dataset.cantidad);
        
        // Limpia el input manual para evitar conflictos
        cantidadManual.value = '';

    }
});

// Maneja la entrada manual de cantidad
cantidadManual.addEventListener('input', (e) => {
    const valor = parseInt(e.target.value);
    if (!isNaN(valor) && valor > 0) {
        cantidadSeleccionada = valor;
        // Desactiva los botones cuando se usa el input manual
        document.querySelectorAll('.btn-cantidad').forEach(btn => btn.classList.remove('activo'));
    } else {
        cantidadSeleccionada = 1; // Valor por defecto si no es válido
    }
});

// 4. Envía el formulario a Google Apps Script
form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // Verificación de producto: Asegurarse de que el producto fue seleccionado de la lista
    if (!productoSeleccionado) {
        mostrarMensaje('Por favor, seleccione un producto de la lista de sugerencias.', 'error');
        return;
    }

    // Datos a enviar
    const ventaData = {
        producto: productoSeleccionado.nombre,
        cantidad: cantidadSeleccionada,
        color: colorInput.value.trim()
    };

    // Deshabilitar botón para evitar envíos dobles
    document.getElementById('btnEnviar').disabled = true;
    mostrarMensaje('Registrando...', 'info');

    try {
        const response = await fetch(SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors', // Necesario para Google Apps Script
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(ventaData)
        });

        // NOTA: Con 'no-cors' no podemos leer la respuesta (response.json()),
        // por lo que asumimos éxito si la solicitud no falló a nivel de red.
        
        mostrarMensaje(`¡Venta de ${ventaData.cantidad} x ${ventaData.producto} registrada con éxito!`, 'exito');
        limpiarFormulario();

    } catch (error) {
        console.error('Error en el registro:', error);
        mostrarMensaje('Error al registrar. Verifique la conexión o la URL del script.', 'error');
    } finally {
        document.getElementById('btnEnviar').disabled = false;
    }
});

// --- FUNCIONES AUXILIARES ---

function mostrarMensaje(texto, tipo) {
    estadoMensaje.textContent = texto;
    estadoMensaje.className = `mensaje-oculto mensaje-${tipo}`;
    setTimeout(() => {
        estadoMensaje.classList.add('mensaje-oculto');
    }, 5000); // Ocultar después de 5 segundos
}

function limpiarFormulario() {
    productoInput.value = '';
    colorInput.value = '';
    cantidadManual.value = '1';
    cantidadSeleccionada = 1;
    productoSeleccionado = null;
    confirmacionProducto.textContent = '';
    
    // Asegurarse de que el botón 1 esté activo por defecto
    document.querySelectorAll('.btn-cantidad').forEach(btn => btn.classList.remove('activo'));
    document.querySelector('[data-cantidad="1"]').classList.add('activo');
    
    productoInput.focus();
}

// Inicialización de la aplicación
document.addEventListener('DOMContentLoaded', () => {
    cargarProductos();
    // Activa el botón de cantidad 1 por defecto al cargar
    document.querySelector('[data-cantidad="1"]').classList.add('activo');
});