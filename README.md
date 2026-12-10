# Bseth Store

Tienda online de **Bseth**, mi emprendimiento de bolsos confeccionados a mano. La diseñé y desarrollé completamente con un objetivo: que comprar sea simple para quien elige su bolso y que administrar la tienda también lo sea para quien la atiende.

**Demo:** [bseth-store.vercel.app](https://bseth-store.vercel.app/)
**Caso de estudio:** [brisadsx.com/proyectos/bseth](https://brisadsx.com/proyectos/bseth)

## Capturas del proyecto

### Página principal

![Página principal de Bseth](docs/inicio.png)

### Catálogo

![Catálogo de productos de Bseth](docs/catalogo.png)

### Panel de administración

![Panel de administración de Bseth](docs/admin.png)

## Contenido

- [Sobre el proyecto](#sobre-el-proyecto)
- [Funcionalidades](#funcionalidades)
- [Cómo funciona una compra con Mercado Pago](#cómo-funciona-una-compra-con-mercado-pago)
- [Tecnologías](#tecnologías)
- [Arquitectura](#arquitectura)
- [Decisiones de diseño y confiabilidad](#decisiones-de-diseño-y-confiabilidad)
- [Primeros pasos](#primeros-pasos)
- [Despliegue](#despliegue)
- [Estado del proyecto](#estado-del-proyecto)
- [Lo que aprendí](#lo-que-aprendí)
- [Licencia y uso](#licencia-y-uso)
- [Autora y contacto](#autora-y-contacto)

## Sobre el proyecto

Bseth es una marca de bolsos hechos a mano, en pequeñas cantidades y con detalles pensados para el día a día. Esta aplicación cubre las dos caras de una tienda real:

- **Para quien compra:** un catálogo visual con variantes y disponibilidad, un carrito que conserva su contenido entre sesiones y un checkout con tres medios de pago y dos modalidades de entrega.
- **Para quien administra:** un panel protegido para consultar pedidos, confirmar transferencias y controlar el stock, con notificaciones por correo electrónico.

Es un proyecto full stack: interfaz, servidor, base de datos, pagos y correos electrónicos conviven en una misma aplicación desarrollada con Next.js.

## Funcionalidades

### Experiencia de compra

- Catálogo de productos con variantes y disponibilidad de stock.
- Visualización interactiva de productos mediante modelos 3D.
- Carrito con persistencia entre sesiones.
- Checkout con validaciones y cálculo de importes.
- Selección de modalidad de entrega.
- Confirmación y seguimiento del estado del pedido.

### Medios de pago

| Medio | Cómo funciona |
|---|---|
| Mercado Pago | Checkout integrado y actualización del estado del pago mediante webhook. |
| Transferencia bancaria | El pedido se crea con descuento y un administrador confirma la acreditación. |
| Efectivo | Disponible para pedidos con retiro, con descuento según las condiciones comerciales. |

Los descuentos se calculan sobre los productos, nunca sobre el costo de envío.

### Entregas

- Envíos dentro de CABA, con el costo calculado durante la compra.
- Retiro sin costo en Palermo Soho.

### Administración

- Acceso protegido para la persona administradora.
- Consulta de pedidos, importes y filtros por estado.
- Confirmación de transferencias.
- Control de disponibilidad e inventario.
- Notificaciones por correo electrónico.

## Cómo funciona una compra con Mercado Pago

El siguiente diagrama representa el flujo general de una compra con Mercado Pago:

```mermaid
sequenceDiagram
    actor Cliente
    participant Web as Tienda (Next.js)
    participant API as API del servidor
    participant DB as Supabase
    participant MP as Mercado Pago
    participant Mail as Correo

    Cliente->>Web: Completa el checkout
    Web->>API: Envía los datos del pedido
    API->>DB: Valida productos, stock e importes
    API->>MP: Solicita la creación del pago
    MP-->>Cliente: Presenta el flujo de pago
    MP->>API: Notifica el resultado mediante webhook
    API->>DB: Actualiza el estado del pedido
    API->>Mail: Gestiona las notificaciones
    Web-->>Cliente: Muestra el estado del pedido
```

El sistema contempla notificaciones repetidas para evitar procesar dos veces una misma operación.

Los pagos por transferencia y efectivo siguen flujos diferentes: el pedido queda sujeto a la confirmación administrativa correspondiente.

## Tecnologías

| Tecnología | Uso |
|---|---|
| Next.js 16 (App Router) | Framework y aplicación full stack |
| React 19 | Interfaz de usuario |
| TypeScript | Tipado estático |
| Tailwind CSS 4 | Estilos |
| Supabase | Base de datos y autenticación |
| Zustand | Estado global del carrito |
| Mercado Pago SDK | Integración de pagos |
| Nodemailer | Envío de correos electrónicos |
| Three.js y React Three Fiber | Visualización 3D |
| Framer Motion | Animaciones |
| Vercel | Plataforma de despliegue |

## Arquitectura

La aplicación utiliza el App Router de Next.js. Las páginas de interfaz y los endpoints del servidor viven dentro del mismo proyecto.

```text
app/
├── admin/                 # Panel administrativo
├── api/
│   ├── admin/             # Operaciones administrativas
│   ├── checkout/          # Procesamiento de compras
│   │   ├── cash/
│   │   └── transfer/
│   ├── coupon/             # Validación de cupones
│   ├── payment-status/    # Consulta del estado de pago
│   ├── shipping/          # Operaciones de envío
│   └── webhooks/
│       └── mercadopago/   # Notificaciones de Mercado Pago
├── auth/                  # Flujos de autenticación
├── checkout/              # Interfaz de compra
├── shop/                  # Catálogo y experiencia 3D
├── success/               # Confirmación de compra
└── utils/                 # Servicios y utilidades
components/                # Componentes compartidos
data/                      # Datos de productos
public/
├── images/                # Recursos visuales
└── models/                # Modelos 3D
store/                     # Estado global
```

## Decisiones de diseño y confiabilidad

Una tienda maneja dinero, pedidos y stock. Por eso, la confiabilidad de las operaciones es tan importante como la experiencia visual.

- **Validaciones en el servidor.** Los importes, el stock y los descuentos deben verificarse del lado del servidor, sin depender de los cálculos del navegador.
- **Control de stock.** La disponibilidad se comprueba al procesar las operaciones para evitar vender unidades que ya no están disponibles.
- **Idempotencia de pagos.** El sistema contempla notificaciones repetidas de Mercado Pago para evitar procesar dos veces una misma operación.
- **Seguimiento de notificaciones.** Los envíos de correo quedan registrados para gestionar errores y reintentos.
- **Separación de credenciales.** Las claves privadas se mantienen del lado del servidor y no deben enviarse al navegador.
- **Reglas comerciales explícitas.** Los descuentos se aplican sobre los productos y no modifican el costo de envío.

## Primeros pasos

### Requisitos

- Node.js 22 o superior.
- npm 10 o superior.
- Un proyecto de Supabase configurado.
- Credenciales de Mercado Pago para el entorno que se vaya a utilizar.
- Una cuenta de Gmail con contraseña de aplicación para el envío de correos.

### Instalación

```bash
git clone https://github.com/brisadsx/bseth-store.git
cd bseth-store
npm install
```

### Configuración

Creá un archivo `.env.local` en la raíz del proyecto y completá las variables de entorno necesarias para los servicios que utiliza la aplicación.

No compartas este archivo ni lo subas al repositorio.

### Variables de entorno

| Variable | Tipo | Descripción |
|---|---|---|
| `NEXT_PUBLIC_BASE_URL` | Pública | URL base de la aplicación |
| `NEXT_PUBLIC_MP_PUBLIC_KEY` | Pública | Clave pública de Mercado Pago |
| `NEXT_PUBLIC_SUPABASE_URL` | Pública | URL del proyecto de Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Pública | Clave pública de acceso a Supabase |
| `MERCADOPAGO_ACCESS_TOKEN` | Privada | Token de acceso de Mercado Pago |
| `MERCADOPAGO_WEBHOOK_URL` | Configuración | URL pública del endpoint de notificaciones |
| `SUPABASE_SERVICE_ROLE_KEY` | Privada | Clave administrativa de Supabase |
| `GMAIL_USER` | Configuración | Cuenta utilizada para enviar correos |
| `GMAIL_APP_PASSWORD` | Privada | Contraseña de aplicación de Gmail |
| `ADMIN_EMAIL` | Configuración | Cuenta autorizada para administrar la tienda |
| `BSETH_CABA_SHIPPING_PRICE` | Configuración | Costo de envío dentro de CABA |
| `BSETH_WHATSAPP_NUMBER` | Configuración | Número de contacto de la tienda |
| `ENVIA_API_TOKEN` | Privada | Credencial del servicio de envíos, si está habilitado |

Las variables con prefijo `NEXT_PUBLIC_` pueden incorporarse al código enviado al navegador. Las credenciales privadas deben utilizarse exclusivamente en el servidor. También hay que evitar enviar información sensible al cliente desde endpoints o componentes.

**Importante:** nunca subas `.env.local` al repositorio ni compartas tokens, claves de servicio o contraseñas.

### Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia el servidor de desarrollo |
| `npm run build` | Genera la compilación de producción |
| `npm run start` | Inicia la aplicación compilada |
| `npm run lint` | Ejecuta ESLint |

Para iniciar la aplicación localmente:

```bash
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000).

## Despliegue

La aplicación está preparada para desplegarse en Vercel.

1. Importar el repositorio en Vercel.
2. Configurar las variables de entorno necesarias para producción.
3. Verificar la conexión con Supabase y su configuración de seguridad.
4. Configurar las credenciales de producción de Mercado Pago.
5. Registrar y verificar la URL pública del webhook en Mercado Pago.
6. Comprobar el envío de correos y el funcionamiento del panel administrativo.
7. Realizar compras de prueba y verificar los distintos estados de pago y pedido.

Las operaciones dependen de servicios externos, por lo que es importante comprobar su integración en el entorno desplegado antes de habilitar las ventas.

## Estado del proyecto

- [x] Catálogo, variantes y visualización 3D.
- [x] Carrito con persistencia.
- [x] Checkout y cálculo de importes.
- [x] Integración de Mercado Pago.
- [x] Flujos de transferencia y efectivo.
- [x] Panel de administración.
- [x] Notificaciones por correo electrónico.
- [x] Pruebas funcionales en entorno local.
- [ ] Validación integral en producción.
- [ ] Lanzamiento público de la tienda.

## Lo que aprendí

- A integrar pagos y webhooks, contemplando notificaciones repetidas y distintos estados de una operación.
- A coordinar stock, pedidos y pagos para mantener la consistencia de la información.
- A diseñar una experiencia que contemple tanto a quien compra como a quien administra.
- A separar responsabilidades entre cliente y servidor para proteger las credenciales y las operaciones sensibles.
- A conectar servicios externos y gestionar sus posibles errores dentro de una aplicación full stack.

## Licencia y uso

© 2026 Brisa Gabriela. Todos los derechos reservados.

Este repositorio se comparte exclusivamente como muestra de trabajo y portfolio profesional. Su publicación no concede una licencia ni autorización para copiar, modificar, distribuir, comercializar o reutilizar el código, total o parcialmente.

La marca Bseth, sus imágenes, diseños y textos también están protegidos y no se autoriza su uso sin consentimiento expreso de sus titulares.

## Autora y contacto

Desarrollado por **Brisa Gabriela**, estudiante de Ingeniería Informática.

- **Portfolio:** [brisadsx.com](https://brisadsx.com)
- **Email:** [contact@brisadsx.com](mailto:contact@brisadsx.com)
- **Instagram:** [@brisadsx](https://www.instagram.com/brisadsx)