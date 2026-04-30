# Omni ERP - Guía de Ejecución

Este documento explica detalladamente cómo ejecutar la aplicación Omni ERP, tanto con Docker Compose como ejecutando los códigos individualmente.

## 📋 Estructura del Proyecto

El proyecto está compuesto por dos aplicaciones principales:

```
prueba_tecnica/
├── backend/              # API REST - NestJS (puerto 3000)
├── frontend/             # Aplicación Web - Angular (puerto 4200)
├── docker-compose.yml    # Orquestación de servicios con Docker
└── README.md            # Este archivo
```

### Backend
- **Framework**: NestJS
- **Puerto**: 3000
- **Lenguaje**: TypeScript
- **Ruta**: `./backend`

### Frontend
- **Framework**: Angular 18
- **Puerto**: 4200
- **Lenguaje**: TypeScript
- **Ruta**: `./frontend`

---

## ⚙️ Requisitos Previos

Para ejecutar la aplicación, necesitas tener instalado:

### Para Docker Compose:
- **Docker**: [Descargar](https://www.docker.com/products/docker-desktop)
- **Docker Compose**: Se incluye con Docker Desktop

### Para ejecución local (sin Docker):
- **Node.js**: v20 o superior ([Descargar](https://nodejs.org/))
- **npm**: Se incluye con Node.js (v10 o superior)
- **Angular CLI**: `npm install -g @angular/cli` (opcional, pero recomendado)

### Verificar instalaciones:
```bash
# Verificar Node.js
node --version

# Verificar npm
npm --version

# Verificar Docker (si lo usarás)
docker --version
docker-compose --version
```

---

## 🚀 Opción 1: Ejecutar con Docker Compose (Recomendado)

Esta es la forma más simple y rápida. Docker Compose levantará automáticamente backend y frontend en contenedores.

### Paso 1: Posicionarte en el directorio raíz del proyecto

```bash
cd c:\Users\alvaro.mena\Documents\prueba_tecnica
```

### Paso 2: Construir e iniciar los servicios

```bash
docker-compose up --build
```

**Explicación del comando:**
- `up`: Levanta todos los servicios definidos en docker-compose.yml
- `--build`: Construye las imágenes Docker antes de ejecutar

### Paso 3: Esperar a que los servicios estén listos

Verás logs en la consola. Espera a que veas mensajes indicando que ambos servicios están corriendo:

```
backend    | [Nest] XXX - XX/XX/XXXX, X:XX:XX PM     LOG [NestFactory] Nest application successfully started
frontend   | xxxx-XX-XX XX:XX:XX ago
```

### Paso 4: Acceder a la aplicación

Una vez que todo esté corriendo:
- **Frontend (Aplicación Web)**: http://localhost:4200
- **Backend (API REST)**: http://localhost:3000

### Paso 5: Detener los servicios

Para detener todos los servicios, presiona `Ctrl + C` en la terminal:

```bash
Ctrl + C
```

Para detener y limpiar completamente:

```bash
docker-compose down
```

---

## 💻 Opción 2: Ejecutar Backend y Frontend Localmente (Desarrollo)

Si prefieres ejecutar el código sin Docker, sigue estos pasos. Es útil para desarrollo.

### Backend - NestJS

#### Paso 1: Navegar al directorio del backend

```bash
cd c:\Users\alvaro.mena\Documents\prueba_tecnica\backend
```

#### Paso 2: Instalar dependencias

```bash
npm install
```

#### Paso 3: Construir la aplicación

```bash
npm run build
```

#### Paso 4: Iniciar el backend

**Opción A: Modo producción**
```bash
npm start
```

**Opción B: Modo desarrollo (con recarga automática)**
```bash
npm run start:dev
```

La API estará disponible en: **http://localhost:3000**

Verás un mensaje como:
```
[Nest] 1234 - 04/30/2026, 10:15:30 AM     LOG [NestFactory] Nest application successfully started
```

---

### Frontend - Angular

#### Paso 1: Abrir una nueva terminal y navegar al directorio del frontend

```bash
cd c:\Users\alvaro.mena\Documents\prueba_tecnica\frontend
```

#### Paso 2: Instalar dependencias

```bash
npm install
```

#### Paso 3: Iniciar el servidor de desarrollo

```bash
npm start
```

Esta es la abreviatura para `ng serve --port 4200`

Verás un mensaje como:
```
✔ Compiled successfully.
Application bundle generation complete. [X seconds]
```

La aplicación estará disponible en: **http://localhost:4200**

#### Paso 4: Compilar para producción (opcional)

Si necesitas hacer un build para producción:

```bash
npm run build
```

O para la configuración de Docker:

```bash
npm run build:docker
```

---

## 📡 Acceso a la Aplicación

Una vez que todo esté ejecutándose:

| Componente | URL | Descripción |
|---|---|---|
| **Frontend** | http://localhost:4200 | Aplicación web de usuario |
| **Backend API** | http://localhost:3000 | API REST para el backend |

---

## 🔄 Flujo de Comunicación

```
Usuario (Navegador)
    ↓
Frontend (Angular - Puerto 4200)
    ↓
Backend API (NestJS - Puerto 3000)
    ↓
Lógica de negocio y datos
```

---

## 📝 Archivos Importantes

### Docker
- `docker-compose.yml`: Orquestación de servicios
- `backend/Dockerfile`: Configuración para construir imagen del backend
- `frontend/Dockerfile`: Configuración para construir imagen del frontend

### Backend
- `backend/package.json`: Dependencias y scripts del backend
- `backend/src/main.ts`: Punto de entrada de la aplicación
- `backend/tsconfig.json`: Configuración de TypeScript

### Frontend
- `frontend/package.json`: Dependencias y scripts del frontend
- `frontend/src/main.ts`: Punto de entrada de Angular
- `frontend/angular.json`: Configuración de Angular
- `frontend/tsconfig.json`: Configuración de TypeScript
- `frontend/nginx.conf`: Configuración de Nginx para Docker

---

## 🛠️ Solución de Problemas

### Problema: Puerto 3000 o 4200 ya está en uso

**Solución:**

Para Docker:
```bash
# Ver qué servicio está usando el puerto
netstat -ano | findstr :3000

# Matar el proceso (Windows PowerShell como Admin)
Stop-Process -Id <PID> -Force
```

Para ejecución local:
Modifica los puertos en:
- Backend: `backend/src/main.ts`
- Frontend: Ejecuta `ng serve --port 5200` (en lugar de 4200)

### Problema: Docker no inicia

**Solución:**
```bash
# Limpiar contenedores y volúmenes
docker-compose down -v

# Intentar nuevamente
docker-compose up --build
```

### Problema: npm install falla

**Solución:**
```bash
# Limpiar caché de npm
npm cache clean --force

# Eliminar carpetas de node_modules y package-lock.json
rm -r node_modules package-lock.json

# Reinstalar dependencias
npm install
```

### Problema: El backend no se conecta a la base de datos

Verificar que el backend esté esperando la base de datos correctamente. Revisar las variables de entorno en `docker-compose.yml` si es necesario.

---

## 📚 Scripts Disponibles

### Backend
```bash
npm run build       # Compilar la aplicación
npm start           # Ejecutar en producción
npm run start:dev   # Ejecutar en desarrollo con recarga automática
```

### Frontend
```bash
npm start           # Ejecutar servidor de desarrollo
npm run build       # Compilar para producción
npm run build:docker # Compilar para Docker
```

---

## 🌐 Variables de Entorno

### Docker
Las variables están definidas en `docker-compose.yml`:

```yaml
environment:
  - NODE_ENV=production
```

### Local
Las variables de entorno se cargan automáticamente desde:
- `frontend/src/environments/environment.ts` (desarrollo)
- `frontend/src/environments/environment.docker.ts` (Docker)

---

## ✅ Checklist de Ejecución

### Con Docker Compose:
- [ ] Verificar que Docker está instalado (`docker --version`)
- [ ] Posicionarse en directorio raíz
- [ ] Ejecutar `docker-compose up --build`
- [ ] Esperar a que ambos servicios inicien
- [ ] Acceder a http://localhost:4200
- [ ] Probar la funcionalidad
- [ ] Detener con `Ctrl + C`

### Ejecución Local:
- [ ] Verificar que Node.js está instalado (`node --version`)
- [ ] Instalar backend: `cd backend && npm install`
- [ ] Instalar frontend: `cd frontend && npm install`
- [ ] Terminal 1: Ejecutar backend (`npm run start:dev`)
- [ ] Terminal 2: Ejecutar frontend (`npm start`)
- [ ] Acceder a http://localhost:4200
- [ ] Probar la funcionalidad

---

## 📞 Soporte

Si encuentras problemas:

1. **Verifica los logs** en la consola
2. **Limpia cachés**: `npm cache clean --force`
3. **Reinicia los servicios**: Detén y vuelve a ejecutar
4. **Verifica puertos**: Asegúrate de que 3000 y 4200 estén disponibles
5. **Actualiza Node.js**: Asegúrate de tener v20 o superior

---

**Última actualización**: Abril 2026
