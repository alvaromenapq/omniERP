# ARCHITECTURE_BRIEF.md — Especificación para el Arquitecto

**Proyecto:** OmniERP — Módulo de Edición de Pedidos (PoC)  
**Destino:** Arquitecto responsable del diseño de frontend y backend  
**Propósito:** Definir con precisión qué construir, con qué tecnologías, y cómo deben interactuar los componentes

---

## 1. Resumen ejecutivo

Se construye una Prueba de Concepto del Módulo de Edición de Pedidos que resuelve dos problemas críticos:

- **Problema A:** Catálogos del formulario de pedidos (ej. "Estados de Pedido", "Métodos de Envío") se consultan a la BD en cada petición. Cada consulta tarda 2 segundos. Se debe implementar una estrategia de caché que elimine este cuello de botella en peticiones subsecuentes.
- **Problema B:** Dos agentes pueden abrir el mismo pedido simultáneamente. Al guardar, el segundo sobrescribe los cambios del primero sin advertencia. Se debe implementar un mecanismo que detecte la colisión y notifique al usuario.

---

## 2. Stack tecnológico — NO negociable

| Capa | Tecnología |
|---|---|
| Backend | **NestJS** (TypeScript) |
| Frontend | **Angular 18+** |
| Persistencia | In-memory (Map/arrays de TypeScript). Sin BD externa |
| Infraestructura | Docker + docker-compose |
| Testing (opcional) | Jest (backend), Jasmine/Jest (frontend) |

> **Nota sobre persistencia:** el reto evalúa arquitectura y patrones, no operaciones de BD. Usar un Map tipado en TypeScript es la elección correcta para la PoC. La interfaz del repositorio debe abstraer completamente el mecanismo de almacenamiento.

---

## 3. Arquitectura del backend (NestJS)

### 3.1 Patrón arquitectónico: Clean Architecture (Hexagonal simplificada)

```
src/
├── orders/
│   ├── domain/
│   │   ├── entities/
│   │   │   └── order.entity.ts          ← clase Order con campos y version: number
│   │   ├── repositories/
│   │   │   └── order.repository.interface.ts   ← IOrderRepository
│   │   └── exceptions/
│   │       └── conflict.exception.ts    ← dominio lanza esto, no HTTP
│   ├── application/
│   │   └── use-cases/
│   │       ├── get-order.use-case.ts
│   │       └── update-order.use-case.ts ← contiene la lógica OCC
│   └── infrastructure/
│       ├── persistence/
│       │   └── in-memory-order.repository.ts   ← implementa IOrderRepository
│       ├── cache/
│       │   ├── cache.service.interface.ts       ← ICacheService
│       │   └── in-memory-cache.service.ts       ← implementa ICacheService
│       └── controllers/
│           └── orders.controller.ts
├── catalogs/
│   ├── domain/
│   │   └── catalog.entity.ts
│   ├── application/
│   │   └── use-cases/
│   │       └── get-catalog.use-case.ts  ← Cache-Aside aquí
│   └── infrastructure/
│       ├── persistence/
│       │   └── in-memory-catalog.repository.ts  ← simula delay de 2s
│       └── controllers/
│           └── catalogs.controller.ts
└── shared/
    └── exceptions/
        └── conflict.exception.ts
```

**Regla de dependencias (obligatoria):**
```
infrastructure → application → domain
```
Ninguna capa interior puede importar de una capa exterior. Los controladores y repositorios concretos dependen de interfaces definidas en dominio.

### 3.2 Módulo de Catálogos — Solución Problema A

**Patrón:** Cache-Aside (Lazy Loading) con TTL

**Flujo:**
```
GET /catalogs/:type
  → GetCatalogUseCase
    → ICacheService.get(key)
      → HIT: retorna en <1ms
      → MISS: IOrderRepository.findByType() [simula 2s delay]
            → ICacheService.set(key, data, ttlMs = 3_600_000)
            → retorna datos
```

**Contrato de `ICacheService`:**
```typescript
interface ICacheService {
  get<T>(key: string): T | null;
  set<T>(key: string, value: T, ttlMs: number): void;
  invalidate(key: string): void;
}
```

**Implementación in-memory:**
```typescript
// estructura interna
Map<string, { data: unknown; expiresAt: number }>
```

**Simulación del delay:** en `InMemoryCatalogRepository.findByType()` agregar `await new Promise(r => setTimeout(r, 2000))` para simular la consulta lenta a BD. Este delay solo debe existir en el repositorio, jamás en el use case ni en el controlador.

**Catálogos requeridos (datos de seed):**
- `order-statuses`: Pendiente, En proceso, Enviado, Entregado, Cancelado
- `shipping-methods`: Terrestre, Aéreo, Express, Punto de entrega

**Endpoint:**
```
GET /api/catalogs/:type
Response 200: { type: string; items: { id: string; label: string }[] }
```

### 3.3 Módulo de Pedidos — Solución Problema B

**Patrón:** Optimistic Concurrency Control (OCC) con campo `version`

**Entidad Order (campos mínimos requeridos):**
```typescript
interface Order {
  id: string;
  customerName: string;
  deliveryAddress: string;
  status: string;          // referencia a catalog order-statuses
  shippingMethod: string;  // referencia a catalog shipping-methods
  internalComment: string;
  version: number;         // CRÍTICO: empieza en 0, se incrementa en cada UPDATE exitoso
  updatedAt: string;       // ISO timestamp
}
```

**Endpoints requeridos:**

```
GET  /api/orders              → lista todos los pedidos
GET  /api/orders/:id          → retorna pedido con su version actual
PUT  /api/orders/:id          → actualiza pedido (ver lógica OCC abajo)
```

**Lógica OCC en `UpdateOrderUseCase`:**
```
1. Recibir: { ...campos, version: number } en el body
2. Buscar el pedido actual en el repositorio
3. Si order.version !== dto.version:
     lanzar ConflictException con { currentData: order }
4. Si no hay conflicto:
     aplicar cambios
     order.version += 1
     order.updatedAt = new Date().toISOString()
     persistir
     retornar order actualizado
```

**Respuestas HTTP:**
```
PUT /api/orders/:id
  Body: { customerName, deliveryAddress, status, shippingMethod, internalComment, version }

  200 OK      → { ...orderActualizado }
  404         → pedido no encontrado
  409 Conflict → {
                   message: "El pedido fue modificado por otro usuario",
                   currentData: { ...estadoActualDelPedido }
                 }
```

**Headers HTTP a implementar (semántica REST correcta):**
- `GET /orders/:id` responde con `ETag: "<version>"`
- `PUT /orders/:id` acepta `If-Match: "<version>"` (alternativa al campo en body; el body es suficiente para la PoC)

### 3.4 Seed de datos

Al iniciar la aplicación, el repositorio in-memory debe pre-cargar al menos **3 pedidos** con datos variados para que el frontend tenga algo que mostrar sin configuración manual.

### 3.5 CORS

Configurar CORS en NestJS para aceptar peticiones desde `http://localhost:4200` (origen del frontend Angular).

---

## 4. Arquitectura del frontend (Angular 18)

### 4.1 Versión y características modernas requeridas

- Angular **18+**
- **Standalone Components** (sin NgModules donde sea posible)
- **Signals** como mecanismo de estado reactivo (no NgRx, no BehaviorSubject para estado local)
- **`effect()`** para reaccionar a cambios de estado (ej: abrir modal de conflicto)
- `ChangeDetectionStrategy.OnPush` en todos los componentes

### 4.2 Estructura de carpetas

```
src/app/
├── core/
│   ├── services/
│   │   ├── orders.service.ts        ← HttpClient, manejo de 409
│   │   └── catalogs.service.ts      ← HttpClient para catálogos
│   └── interceptors/
│       └── error.interceptor.ts     ← captura errores globales (opcional)
├── features/
│   └── orders/
│       ├── orders-list/
│       │   ├── orders-list.component.ts
│       │   └── orders-list.component.html
│       └── order-edit/
│           ├── order-edit.component.ts     ← formulario maestro-detalle
│           ├── order-edit.component.html
│           └── conflict-dialog/
│               ├── conflict-dialog.component.ts
│               └── conflict-dialog.component.html
└── app.routes.ts
```

### 4.3 Gestión de estado con Signals

**En `OrdersService` (o un store dedicado):**
```typescript
// signals de estado
readonly currentOrder = signal<Order | null>(null);
readonly conflictData = signal<Order | null>(null);  // se llena con el 409
readonly isLoading = signal<boolean>(false);
readonly catalogs = signal<CatalogsMap>({});
```

**En el componente de edición:**
```typescript
// effect que reacciona al conflicto
effect(() => {
  if (this.ordersService.conflictData()) {
    this.openConflictModal();
  }
});
```

### 4.4 Flujo de edición y detección de conflicto

```
1. Usuario abre lista de pedidos (GET /api/orders)
2. Selecciona un pedido (GET /api/orders/:id) → se almacena version local
3. Los desplegables del formulario se llenan con GET /api/catalogs/:type
4. Usuario edita campos
5. Usuario guarda → PUT /api/orders/:id con { ...cambios, version: versionLocal }

   CASO A — 200 OK:
     currentOrder.set(responseData)
     Mostrar mensaje de éxito

   CASO B — 409 Conflict:
     conflictData.set(response.error.currentData)
     effect() detecta el cambio → abre modal
```

### 4.5 Modal de conflicto (UX requerida)

El modal debe mostrar:
- Mensaje claro: _"Este pedido fue modificado por otro agente mientras lo editabas."_
- Los **datos actuales del servidor** (versión con los cambios del otro agente)
- Dos acciones:
  - **"Recargar pedido"** → descarta cambios locales, carga la versión nueva
  - **"Cancelar"** → cierra el modal, los cambios locales se mantienen visibles en el formulario (el usuario puede decidir qué hacer)

> No se requiere CSS avanzado. Puede ser un `<dialog>` nativo o un componente Angular Material básico.

### 4.6 Comportamiento de los catálogos en el frontend

- Se solicitan al montar el componente de edición
- **La primera carga puede tardar ~2 segundos** (el backend está haciendo la consulta real)
- Las **cargas subsecuentes deben ser instantáneas** (el backend ya tiene el cache)
- El frontend debe mostrar un indicador de carga mientras espera los catálogos
- No se implementa caché en el frontend; la estrategia de caché vive completamente en el backend

---

## 5. Contrato de API completo

```
GET    /api/catalogs/order-statuses
GET    /api/catalogs/shipping-methods
GET    /api/orders
GET    /api/orders/:id
PUT    /api/orders/:id
```

Todos los endpoints retornan `Content-Type: application/json`.  
Todos los errores siguen el formato:
```json
{
  "statusCode": 409,
  "message": "string descriptivo",
  "currentData": { ... }   ← solo en 409
}
```

---

## 6. Infraestructura Docker

**Servicios requeridos en `docker-compose.yml`:**

| Servicio | Puerto host | Puerto contenedor | Imagen base |
|---|---|---|---|
| `backend` | 3000 | 3000 | node:20-alpine |
| `frontend` | 4200 | 4200 | node:20-alpine |

**Requisitos:**
- El `docker-compose up` debe levantar ambos servicios sin configuración manual adicional.
- El frontend debe apuntar al backend por variable de entorno o por nombre de servicio Docker (`http://backend:3000`).
- El backend debe tener el seed de datos listo al arrancar.

---

## 7. Lo que se evalúa (criterios del panel)

| Criterio | Indicador concreto |
|---|---|
| Desacoplamiento | Los use cases no importan nada de NestJS ni de HTTP |
| SOLID | ICacheService e IOrderRepository son interfaces, no clases concretas |
| OCC correcto | PUT con version desactualizada devuelve 409 con currentData |
| Caché efectiva | Segunda petición al mismo catálogo responde en <50ms |
| Angular moderno | Signals, OnPush, standalone components, effect() para conflicto |
| UX de conflicto | Modal informativo con opción de recargar o mantener cambios |

---

## 8. Lo que NO se evalúa

- Autenticación o autorización
- Persistencia real en BD
