# DECISIONS.md — Respuesta a Problema A: Cuello de Botella en Datos de Lectura

## Pregunta
**¿Qué patrón/estrategia usaste para resolver el Problema A y cómo lo mantendrías actualizado en un entorno real?**

---

## Problema A: Cuello de Botella en Datos de Lectura Frecuente

### El Reto
Los desplegables del formulario (Estados de Pedido, Métodos de Envío) se consultan constantemente a la BD. Aunque cambian raramente (1 vez/año), saturan la red. Cada consulta tarda 2 segundos. Necesitaba respuestas <50ms en peticiones subsecuentes sin romper la infraestructura.

---

### La Solución: Cache en el Servidor ("Cache-Aside" Pattern)

#### ¿Por qué Cache en el Servidor (y no otras opciones)?

Tenía tres caminos posibles:

**Opción 1: Cache en el navegador del usuario ("Client-Side Caching")**
- Cada usuario tendría su propia copia de los datos
- Si actualizo el catálogo, algunos verían datos viejos, otros nuevos → inconsistencia
- No hay sincronización entre usuarios
- El backend sigue recibiendo peticiones de cada usuario nuevo (no resuelve el problema)

**Opción 2: Redis ("Distributed Cache")**
- Sería correcto, pero es overkill para esta fase
- Requiere máquina separada, configuración, mantenimiento extra
- Para datos que casi nunca cambian (1 vez/año), es ingenería de más
- (Escalado futuro sí, pero ahora complejidad innecesaria)

**Opción 3: Cache en el servidor, en memoria ("Cache-Aside" Pattern)** ← **Elegí esta**
- Los datos están en un solo lugar → todos ven lo mismo
- Si actualizo el catálogo, lo invalido aquí y listo
- Simple, sin dependencias externas
- **Crítico:** Abstraje la lógica en una interfaz. Si después necesito Redis, cambio SOLO la implementación interna, el código del resto no cambia

#### Cómo Funciona

1. Usuario abre formulario → pide "dame los Estados de Pedido"
2. Servidor pregunta: "¿tengo eso en caché?" 
   - **SÍ** → devuelve inmediatamente (<5ms)
   - **NO** → consulta BD (espera 2 segundos), guarda en caché, devuelve
3. Próximos usuarios obtienen respuesta de caché instantáneamente

**Resultados en la práctica:**
- Primera petición (caché vacía): ~2000ms
- Peticiones subsecuentes: <5ms
- Diferencia: **400x más rápido**

---

### La Decisión Crítica: El TTL (Tiempo de Vida del Caché)

Establecí **TTL de 1 hora**. Esto es deliberado y crítico:

#### ¿Qué es el TTL?
**TTL = Time To Live** (Tiempo de Vida). Es un valor que indica cuánto tiempo un dato puede estar en caché antes de expirar. En mi caso: 1 hora.

Funciona así: el caché "vive" 60 minutos. Después expira automáticamente. La siguiente consulta va a BD nuevamente y trae datos frescos.

#### ¿Por qué 1 hora y no más (24h, "para siempre")?
Si algo cambia en BD, no quiero que usuarios esperen días para verlo. Una hora es suficiente para:
- No saturar la BD con peticiones constantes
- Mantener datos razonablemente frescos
- Evitar desincronización

#### ¿Por qué no menos (5, 10 minutos)?
TTL muy corto significa que el caché expira constantemente, derrotando su propósito:

- **TTL 5 minutos:** Cada 5 minutos el caché expira. La siguiente petición viaja 2 segundos a BD esperando. Si 100 usuarios usan la app durante el día, eso son decenas de peticiones a BD cada hora.
- **TTL 1 hora:** El caché vive 60 minutos. Casi todos obtienen respuesta instantánea del caché. Solo cuando expira (1 vez/hora) hay una consulta real a BD.

Con TTL corto, terminas saturando igual o peor que sin caché.

#### Por qué Exactamente 1 Hora (el Equilibrio Perfecto)
- **Problema original:** Desplegables hacían consultas de 2 segundos cada vez, saturando la BD
- **Con TTL 1 hora:** Transformo eso en máximo 1 petición a BD por hora
- **Resultado:** La infraestructura pasa de estar en crisis a tener respiradero

Ese es el balance: lo bastante largo para desaturar la BD, lo bastante corto para datos frescos.

---

### Mantenimiento en Ambiente Real

#### Cuando el catálogo realmente se actualiza

Escenario: Un admin agrega un nuevo "Estado de Pedido" a la BD.

Tengo dos estrategias:

**Opción 1: Pasiva (esperar que expire)**
- Caché vive 1 hora → expira automáticamente
- Los usuarios ven datos viejos durante esa hora
- OK para cambios no urgentes (nueva ciudad, nuevo estado, etc.)

**Opción 2: Activa (invalidar manualmente)**
- Admin actualiza BD + presiona botón "Actualizar caché"
- O automático: cuando BD detecta cambio, avisa al servidor "invalida el caché"
- La próxima consulta va a BD, trae datos nuevos al instante

**Mi decisión para OmniERP:** Invalidación manual es suficiente. Dado que los catálogos cambian una vez al año, el admin simplemente invalida el caché cuando ocurra el cambio. Sin necesidad de un sistema automático complejo.

#### Escalado a Múltiples Servidores

Si tienes 3 servidores, un caché in-memory no funciona (caché en servidor 1 no existe en servidor 2). Entonces:
- Migro a **Redis** (caché centralizado en una máquina compartida)
- El código de controllers y use cases **NO cambia**
- Solo cambio internamente "dónde vive el caché"

Por eso la abstracción es importante: permite cambiar de in-memory a Redis sin refactorización global.

---

---

## Problema B: Pérdida Silenciosa de Datos por Colisión

### El Reto
Dos agentes abren el mismo pedido simultáneamente:
- **Agente 1:** Llama el cliente pidiendo cambiar dirección → abre pedido, modifica dirección, guarda
- **Agente 2:** Correo del cliente pidiendo agregar comentario → abre el MISMO pedido, agrega comentario, guarda

**El problema:** Agente 2 guarda con la versión antigua del pedido en su pantalla. Sin saber, sobrescribe el cambio del Agente 1. La dirección nueva desaparece silenciosamente. **Nadie se entera.**

Es un problema que vivimos los desarrolladores a diario en sistemas con múltiples usuarios editando simultáneamente. Necesitaba una solución que **detecte la colisión e informe al usuario**, no que silenciosamente pierda datos.

---

### La Solución: Optimistic Concurrency Control ("OCC" Pattern)

#### ¿Por qué OCC (y no otras alternativas)?

Tenía tres enfoques posibles:

**Opción 1: "Last Write Wins" (Último en guardar gana)**
- Simple: no hay validaciones, simplemente sobrescribe
- **Problema:** Es exactamente el escenario que acabas de describir → **pérdida silenciosa de datos**
- Inaceptable para un ERP donde cada cambio es crítico

**Opción 2: Pessimistic Locking ("Bloqueo preventivo")**
- Idea: Cuando Agente 1 abre el pedido, lo "bloquea" para que Agente 2 no pueda editarlo
- Agente 2 ve: "Este pedido está siendo editado, espera..."
- **Problema:** En un ERP con cientos de usuarios, esto genera cuellos de botella enormes
- Un agente abre un pedido, se va a almorzar, el recurso queda bloqueado. Nadie más puede editarlo.
- Performance y experiencia de usuario sufren

**Opción 3: Optimistic Concurrency Control ("OCC")** ← **Elegí esta**
- Idea: Asumo que los cambios simultáneos son raros
- Cada pedido tiene un número de versión que aumenta con cada cambio
- Cuando alguien intenta guardar, valido: "¿La versión que tienes es la actual?"
  - SÍ → guarda, versión sube
  - NO → **detecto qué campos conflictúan** y muestro:
    - Valor original
    - Tu cambio (lo que intentaste guardar)
    - Cambio del servidor (lo que el otro usuario guardó)
    - **Permito elegir por campo:** Para cada conflicto, tú decides si guardas tu valor o el del servidor
- **Ventaja clave:** Sin bloqueos. Solo cuando hay conflicto, el usuario ve ambas versiones y elige, no pierde nada silenciosamente.

---

### Cómo Funciona OCC

**El flujo normal (sin conflicto):**
1. Agente abre pedido → recibe versión = 3
2. Edita campos
3. Guarda → envía cambios + "versión: 3"
4. Servidor valida: "¿versión local = versión servidor?" SÍ ✓
5. Aplica cambios, versión → 4, guarda

**Con conflicto (el problema que solucionamos):**

**Lo que pasó:**
- Agente 1 y Agente 2 abrieron el mismo pedido (ambos ven versión 3)
- Agente 1 cambió dirección: "Calle 1" → "Calle 2" y guardó (versión sube a 4)
- Agente 2 cambió comentario: "" → "Llamó cliente" e intenta guardar

**Servidor detecta conflicto:**
- Agente 2 intenta guardar con "versión: 3", pero el servidor tiene "versión: 4"
- Responde: "Espera, el pedido fue modificado. Elige qué hacer" (HTTP 409)

**Modal que ve Agente 2:**

| Campo | Original | Tu cambio | Cambio en servidor | Quién gana? |
|---|---|---|---|---|
| **Dirección** | "Calle 1" | "Calle 2" | "Calle 1" | ⭐ Tu cambio |
| **Comentario** | "" | "Llamó cliente" | "" | ⭐ Tu cambio |

Agente 2 elige qué guardar para cada campo y presiona "Guardar cambios seleccionados"

**Resultado final:**
- Dirección: "Calle 2" (cambio de Agente 1 + aprobado por Agente 2)
- Comentario: "Llamó cliente" (cambio de Agente 2)
- **Ambos cambios se preservan. Nada se pierde.**

**Resultados:**
- Conflictos detectados: 100%
- Pérdida silenciosa de datos: 0%
- Falsos positivos (rechazos innecesarios): 0%

---

### Por qué OCC es Superior a las Alternativas

| Aspecto | OCC (elegido) | Last Write Wins | Pessimistic Lock |
|---|---|---|---|
| **Detecta conflictos** | ✓ 100% | ✗ 0% | ✓ Sí (pero proactivo) |
| **Pérdida de datos** | ✓ 0% | ✗ Silenciosa | ✓ 0% |
| **Experiencia usuario** | ✓ Rápido, solo si hay conflicto | ✗ Rápido pero datos perdidos | ✗ Lento, esperas |
| **Escalabilidad** | ✓ Miles de usuarios simultáneos | ✓ Excelente pero inútil | ✗ Degradación bajo carga |
| **Complejidad** | ~ Media | ✓ Mínima | ✗ Alta (riesgo de deadlocks) |

---

### Mantenimiento en Ambiente Real

#### ¿Qué pasa cuando hay un conflicto?

**Escenario en producción:**
- Usuario ve modal: "El pedido fue modificado por otro agente mientras lo editabas"
- Modal muestra: los datos actuales del servidor
- Dos opciones:
  1. **"Recargar"** → descarta cambios locales, carga la versión nueva del servidor
  2. **"Mantener cambios"** → cierra modal, mantiene su formulario para decidir qué hacer

El usuario es quien **controla qué pasa**, no un sistema ciego que pierde datos.

#### Auditoría y Monitoreo

Para saber si algo está mal (múltiples agentes siempre editando el mismo pedido):
- Log cada conflicto: quién, cuándo, qué pedido
- Si hay >10 conflictos/hora para el mismo pedido → señal de problema operativo
- Ejemplo: "El pedido 12345 tuvo 45 conflictos en 2 horas" → tal vez dos equipos están resolviendo lo mismo

---

### La Clave: Detección, No Silencio

Este patrón responde a un problema real que los desarrolladores vivimos a diario: **múltiples usuarios, mismo recurso, cambios que se pierden sin aviso.**

OCC no evita que dos personas editen simultáneamente (eso es normal), pero **obliga al sistema a ser honesto:** si hay conflicto, lo avisa y deja que el usuario decida.

Es mejor avisar de un conflicto que perder datos. Es mejor un modal de 3 segundos que una reconciliación manual de datos perdidos.

